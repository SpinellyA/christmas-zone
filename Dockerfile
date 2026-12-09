# The whole site as one container: the ASP.NET Core API, which also serves the built SvelteKit site from the same
# address (see api/TheChristmasZone.Api/Shared/WebApp/ and DEPLOY.md). Render builds it from render.yaml.
# Build it yourself from the repository root:   docker build -t tcz .
# Run it:   docker run -p 8080:8080 -e ConnectionStrings__Party=... -e Auth__JwtSigningKey=... -e Locations__BlurSecret=... tcz

# --- 1. Build the web app with Node -------------------------------------------------------------------------------
# Node 24: web/scripts/after-build.ts is TypeScript that Node runs directly (Node 22.18 or later).
FROM node:24-slim AS web
WORKDIR /web

# Install first, from the package files alone, so Docker can reuse this layer until the packages change.
COPY web/package.json web/package-lock.json web/.npmrc ./
RUN npm ci

COPY web/ ./
# "/": the API serves the site, so the app calls /api/... and /hubs/party on its own address. With no API running
# during this build, the public pages are prerendered as the neutral shell (no people, never the demo data); the API
# adds each player card's link preview when it serves the page.
ENV VITE_API_URL=/
# Render passes RENDER=true; the build guard (web/scripts/renderBuildGuard.ts) then refuses to build without an API.
ARG RENDER
RUN npm run build

# --- 2. Build the API with the .NET 10 SDK ------------------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
# The processor the image is for (amd64 on Render), so only that one's native files (SkiaSharp) are published,
# not Windows', macOS' and ARM's too: that keeps the image hundreds of MB smaller.
ARG TARGETARCH
WORKDIR /src

# Restore first, from the project file alone, so Docker can reuse this layer until the packages change.
COPY api/TheChristmasZone.Api/TheChristmasZone.Api.csproj TheChristmasZone.Api/
RUN dotnet restore TheChristmasZone.Api/TheChristmasZone.Api.csproj --arch $TARGETARCH

COPY api/TheChristmasZone.Api/ TheChristmasZone.Api/
RUN dotnet publish TheChristmasZone.Api/TheChristmasZone.Api.csproj \
    --configuration Release \
    --arch $TARGETARCH \
    --self-contained false \
    --no-restore \
    --output /app \
    -p:UseAppHost=false

# --- 3. Run on the small ASP.NET runtime image ---------------------------------------------------------------------
# "chiseled": no shell, no package manager, runs as a non-root user ("app") by default.
# "-extra": adds the culture data (ICU) and time zones, so tags with accents ("Ñiño" → "nino") work as on your machine.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled-extra AS runtime
WORKDIR /app
COPY --from=api /app .
# The built site, served by the API (WebApp:Folder). Read-only for the app user, which is all it needs.
COPY --from=web /web/build ./wwwroot
ENV WebApp__Folder=/app/wwwroot

# 8080 unless the host says otherwise: Render sets PORT and Program.cs listens on it (see Shared/Hosting/HostingPort.cs).
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID

ENTRYPOINT ["dotnet", "TheChristmasZone.Api.dll"]

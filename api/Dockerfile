# The API as a container image (Render builds it from this folder; see ../DEPLOY.md).
# Build: docker build -t tcz-api .        (run from api/)

# --- 1. Build with the .NET 10 SDK ------------------------------------------------------------------------------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
# The processor the image is for (amd64 on Render), so only that one's native files (SkiaSharp) are published,
# not Windows', macOS' and ARM's too: that keeps the image hundreds of MB smaller.
ARG TARGETARCH
WORKDIR /src

# Restore first, from the project file alone, so Docker can reuse this layer until the packages change.
COPY TheChristmasZone.Api/TheChristmasZone.Api.csproj TheChristmasZone.Api/
RUN dotnet restore TheChristmasZone.Api/TheChristmasZone.Api.csproj --arch $TARGETARCH

COPY TheChristmasZone.Api/ TheChristmasZone.Api/
RUN dotnet publish TheChristmasZone.Api/TheChristmasZone.Api.csproj \
    --configuration Release \
    --arch $TARGETARCH \
    --self-contained false \
    --no-restore \
    --output /app \
    -p:UseAppHost=false

# --- 2. Run on the small ASP.NET runtime image ---------------------------------------------------------------------
# "chiseled": no shell, no package manager, runs as a non-root user ("app") by default.
# "-extra": adds the culture data (ICU) and time zones, so tags with accents ("Ñiño" → "nino") work as on your machine.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled-extra AS runtime
WORKDIR /app
COPY --from=build /app .

# 8080 unless the host says otherwise: Render sets PORT and Program.cs listens on it (see Shared/Hosting/HostingPort.cs).
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER $APP_UID

ENTRYPOINT ["dotnet", "TheChristmasZone.Api.dll"]

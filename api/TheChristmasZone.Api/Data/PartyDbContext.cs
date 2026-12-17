using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Activities;
using TheChristmasZone.Api.Features.Announcements;
using TheChristmasZone.Api.Features.Awards;
using TheChristmasZone.Api.Features.Brackets;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Info;
using TheChristmasZone.Api.Features.Location;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.Playlist;
using TheChristmasZone.Api.Features.Potluck;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Features.Tab;

namespace TheChristmasZone.Api.Data;

/// <summary>
/// The one database for the whole party. Each table's class lives in its feature folder;
/// keys, unique indexes and composite keys are declared with attributes on those classes.
/// </summary>
public sealed class PartyDbContext(DbContextOptions<PartyDbContext> options) : DbContext(options)
{
    public DbSet<PartyDetails> PartyDetails => Set<PartyDetails>();
    public DbSet<Venue> Venues => Set<Venue>();
    public DbSet<InfoSection> InfoSections => Set<InfoSection>();
    public DbSet<FaqItem> FaqItems => Set<FaqItem>();
    public DbSet<Participant> Participants => Set<Participant>();
    public DbSet<ParticipantPhoto> ParticipantPhotos => Set<ParticipantPhoto>();
    public DbSet<PartyEvent> PartyEvents => Set<PartyEvent>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<TeamMember> TeamMembers => Set<TeamMember>();
    public DbSet<EventResult> EventResults => Set<EventResult>();
    public DbSet<PodiumPlace> PodiumPlaces => Set<PodiumPlace>();
    public DbSet<PodiumPlaceMember> PodiumPlaceMembers => Set<PodiumPlaceMember>();
    public DbSet<BracketEntrant> BracketEntrants => Set<BracketEntrant>();
    public DbSet<BracketMatchWinner> BracketMatchWinners => Set<BracketMatchWinner>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<SantaPairing> SantaPairings => Set<SantaPairing>();
    public DbSet<SantaSwapRequest> SantaSwapRequests => Set<SantaSwapRequest>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<PotluckSlot> PotluckSlots => Set<PotluckSlot>();
    public DbSet<TabEntry> TabEntries => Set<TabEntry>();
    public DbSet<SongRequest> SongRequests => Set<SongRequest>();
    public DbSet<SongVote> SongVotes => Set<SongVote>();
    public DbSet<ActivityIdea> ActivityIdeas => Set<ActivityIdea>();
    public DbSet<ActivityIdeaVote> ActivityIdeaVotes => Set<ActivityIdeaVote>();
    public DbSet<Award> Awards => Set<Award>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Enums are stored by name ("Meal", not 0), so the tables read well
        // and reordering an enum can never change what old rows mean.
        configurationBuilder.Properties<ActivityKind>().HaveConversion<string>();
        configurationBuilder.Properties<EventType>().HaveConversion<string>();
        configurationBuilder.Properties<EventFormat>().HaveConversion<string>();
        configurationBuilder.Properties<EventScoring>().HaveConversion<string>();
        configurationBuilder.Properties<AnnouncementTag>().HaveConversion<string>();
        configurationBuilder.Properties<SecretSantaState>().HaveConversion<string>();
        configurationBuilder.Properties<SantaSwapStatus>().HaveConversion<string>();
        configurationBuilder.Properties<ParticipantStatus>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // A host (or a seat's opener) who leaves the guest list leaves the event (or seat) behind, without them.
        modelBuilder.Entity<PartyEvent>()
            .HasOne(partyEvent => partyEvent.Host).WithMany().HasForeignKey(partyEvent => partyEvent.HostId)
            .OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<PotluckSlot>()
            .HasOne(slot => slot.OpenedBy).WithMany().HasForeignKey(slot => slot.OpenedById)
            .OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<PotluckSlot>()
            .HasOne(slot => slot.ClaimedBy).WithMany().HasForeignKey(slot => slot.ClaimedById);

        // One tab row per friend, keyed by the friend.
        modelBuilder.Entity<TabEntry>()
            .HasOne(entry => entry.Participant).WithOne().HasForeignKey<TabEntry>(entry => entry.ParticipantId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

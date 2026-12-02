# Stagepoi

Stagepoi ("stage" + "POI", point of interest) helps music fans find local live music, from the smallest pub gig to festivals, and keep track of what they attended.

## Language

**Stagepoi**:
The official product name; the domain is stagepoi.com. `stagepoi` (lowercase) is used for internal identifiers such as packages.
_Avoid_: StagePOI, Stage POI

### Music

**Concert**:
A real-world live music event at a known place and time, where live music is the main reason to go. Any size, from a spontaneous street session to a large hall show. It has zero or more Artists, and exists exactly once however many Sources report it.
_Avoid_: Event, Gig, Show

**Open Stage**:
A Concert with no fixed Artists by design, such as an open mic, jam session or street session. Flagged for review as a special case.
_Avoid_: Unbilled concert

**Lineup TBA**:
A Concert whose Artists exist but haven't been announced yet; it is expected to gain Artists from later Listings.

**Lifecycle Status**:
Whether a Concert is still going ahead: scheduled, cancelled, postponed, moved or unconfirmed. Separate from its Review Status.

**Artist**:
Anyone who performs at a Concert: a band, solo musician, DJ, choir or orchestra. An Artist exists once, whatever name variants Sources use for it.
_Avoid_: Band, Act, Performer

**External Link**:
A reference from an Artist to the same Artist on another service (MusicBrainz, Spotify, Bandcamp, SoundCloud, YouTube, a website), with that service's ID and URL.

**Ticket Offer**:
One place where tickets for a Concert are sold (box office, Eventim, Reservix…), with its link if it has one (a door price has none) and, if known, price, currency and availability (available, sold out, at the door only). It has at least a link or a price. Stagepoi links to Ticket Offers; it never sells tickets.
_Avoid_: Ticket link, Ticket

**Festival**:
A multi-day or multi-stage music event that contains many Concerts. Modelled separately, later.

**Venue**:
A place where Concerts happen: clubs, pubs, halls, cultural centres and outdoor spots.
_Avoid_: Location, Club, Place

**City**:
The area a Venue belongs to, with its country and time zone. Coverage expands City by City.
_Avoid_: Region, Town, Market

**Unlisted Venue**:
The one catch-all Venue per city for one-off spots, such as a park or street corner. A Concert there carries its own coordinates and place description; a spot that keeps recurring is promoted to a real Venue.
_Avoid_: Special venue, Pop-up venue

**Venue Candidate**:
A place suggested as a Venue (from a Source or by discovery) that hasn't been accepted into the registry yet.

### Data

**Fetch**:
One stored copy of what a Source returned at a point in time (a page, feed or email), kept as it arrived so extraction can be re-run and evals have fixed inputs.
_Avoid_: Snapshot, Crawl, Scrape

**Source**:
Anywhere Concert data is obtained from, such as a Venue's website, an RSS or iCal feed, a newsletter, or an aggregator API.
A Source can be disabled (not fetched for a while, its Fetches kept) or retired (after an opt-out or when its extractor is retired: never fetched, all its Fetches deleted).
_Avoid_: Feed, Provider, Integration

**Listing**:
One Concert as extracted, in structured form, from one Fetch. Many Listings can point to the same Concert, and every Listing points back to its Fetch.
_Avoid_: Record, Entry, Raw event

**Source Tag**:
A label a Source attaches to a Listing as given (a genre like "Punk", a tour or series name), stored raw with where it came from. Normalising Source Tags into genres or Tours happens later.
_Avoid_: Genre, Category

**Source Rank**:
How authoritative a Source is when Sources disagree: the Venue's own Source, then a ticket shop, then a city listing such as SAX, then an aggregator.

**Extraction Status**:
Whether a Listing was parsed correctly from its Source: ok, partial (stored without the facts that failed validation) or failed.

**Review Status**:
Whether a Concert or Venue Candidate is trusted: accepted, needs-review or rejected.

# RentCast rental search

## Source and response contract

CheapRent calls `GET https://api.rentcast.io/v1/listings/rental/long-term` from the Cloudflare Worker. The API key is sent in the `X-Api-Key` header and must be configured only as the `RENTCAST_API_KEY` Worker secret:

```sh
npx wrangler secret put RENTCAST_API_KEY
```

RentCast's documented rental response is an array of listing objects. The integration uses documented fields including `id`, `formattedAddress`, `addressLine1`, `addressLine2`, `city`, `state`, `zipCode`, `latitude`, `longitude`, `propertyType`, `bedrooms`, `bathrooms`, `squareFootage`, `status`, `price`, `listingType`, `listedDate`, `lastSeenDate`, `daysOnMarket`, `mlsName`, and `mlsNumber`. It does not expect or create photos or listing URLs. Agent and office contact details from the provider response are discarded by the normalizer.

RentCast documents `bedrooms=0` for studios and supports the case-sensitive property types `Single Family`, `Condo`, `Townhouse`, `Manufactured`, `Multi-Family`, and `Apartment`. Price ranges use `price=min:max`; omitted bounds are represented by `*`. Location may be specified by ZIP, city/state, or GPS coordinates. Radius is supported only with coordinates (or a full address), so CheapRent validates it as GPS-only instead of implying a ZIP/city radius that the provider does not accept. Status is fixed to `Active`.

RentCast currently returns result pages in `lastSeenDate` descending order and supports `limit`/`offset` pagination, up to 500 at the provider. CheapRent caps requests to 100 records per page and applies the selected price ordering to that fetched page. The API response marks the sort scope as `page` so clients do not mistake provider pagination order for a globally price-sorted result set.

## Search API

`GET /api/rentals` accepts:

| Query parameter                   | Meaning                                                            |
| --------------------------------- | ------------------------------------------------------------------ |
| `zipCode`                         | Five digit US ZIP code.                                            |
| `city`, `state`                   | City plus two-letter state abbreviation.                           |
| `latitude`, `longitude`, `radius` | GPS search and radius in miles (maximum 100; default 10).          |
| `minRent`, `maxRent`              | Monthly rent bounds.                                               |
| `minBedrooms`                     | Minimum bedroom count; `0` means studios.                          |
| `propertyType`                    | Repeat the key or separate supported values with `                 | `.  |
| `limit`, `offset`                 | Page size 1–100 and an offset divisible by the page size.          |
| `sort`                            | `price_asc` or `price_desc`; applied to the current provider page. |

Exactly one location mode is required. The response returns normalized `listings`, `pagination`, the `RentCast` source label, and whether KV served the result. Provider errors are mapped to safe HTTP errors, and upstream requests time out after eight seconds.

## Cache and logs

The Worker uses the `RENTAL_SEARCH_CACHE` KV binding declared in `wrangler.jsonc`. Wrangler can provision the KV namespace during deploy; local Wrangler development uses its local binding. Search result records are cached for 120 seconds under a SHA-256 key derived from the canonical provider query. KV is not used for payments, auth sessions, search quotas, or user usage state. The route returns `Cache-Control: private, no-store`; only the server-side provider data cache uses KV.

Structured Cloudflare Worker logs record provider outcome, HTTP status, elapsed time, and item count. They omit API keys, search locations, request URLs, and user identifiers. Cache hit/miss events are logged separately from RentCast request events.

## References

- [RentCast Rental Listings endpoint](https://developers.rentcast.io/reference/rental-listings-long-term)
- [RentCast search queries and numeric ranges](https://developers.rentcast.io/reference/search-queries)
- [RentCast property types and studio bedrooms](https://developers.rentcast.io/reference/property-types)
- [RentCast pagination](https://developers.rentcast.io/reference/pagination)
- [Cloudflare KV bindings and Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)

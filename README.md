# Tildes for Everything

[![License](https://img.shields.io/badge/license-ISC-blue.svg)](LICENSE.md)

Tildes for Everything is an implementation of the Everything API guidelines for the Tildes site. It allows you to connect to Tildes through the Everything middleware, providing a unified interface for making requests.

## Features

- Seamless integration with Tildes site
- Consolidated API access through the Everything middleware
- Streamlined request handling

## Getting Started

To get started with Tildes for Everything, follow these steps:

1. Clone the repository: `git clone https://github.com/everything-gripe/tildes-for-everything.git`
2. Install the required dependencies: `npm install`
3. Start the development server: `npm run start:dev`
4. Access Tildes through the Everything middleware by constructing the request URL in the format: `https://everything.gripe/user/localhost:3000:<username>`

## Configuration

| Variable | Description |
| --- | --- |
| `TILDES_SITE_ORIGIN` | Origin used for HTML scraping (default: `https://tildes.net`). |
| `TILDES_API_BASE` | Optional origin that serves `/api/beta/...`. When set (and `TILDES_USE_BETA` is not `0`), JSON is tried first with HTML scrape fallback. |
| `TILDES_USE_BETA` | Set to `0` to force HTML scrape even if `TILDES_API_BASE` is set. |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Sent as `x-vercel-protection-bypass` only when calling `*.gripe` or `*.vercel.app` upstream hosts. |
| `EVERYTHING_SERVICE_ORIGIN` | Public base URL used in self-post links (defaults to `https://tildes.z.gripe` or `VERCEL_URL`). |

**Note:** Production [tildes.net](https://tildes.net) does not expose `/api/beta` yet (that API is on Tildes develop). This adapter scrapes public HTML by default and will automatically prefer beta JSON when you point `TILDES_API_BASE` at an instance that serves it.

## Contributing

Contributions are welcome! If you would like to contribute to Tildes for Everything, please follow the guidelines outlined in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Tildes for Everything is licensed under the [ISC License](LICENSE.md).

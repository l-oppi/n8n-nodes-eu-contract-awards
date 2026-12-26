# n8n-nodes-eu-contract-awards

This is an n8n community node. It finds out **which companies win public contracts in the EU**, for how much and from which buyer, and returns **one item per winning company**.

The data comes from the contract award notices of [TED (Tenders Electronic Daily)](https://ted.europa.eu), the official EU journal for public procurement. The node runs the Apify Actor [EU Tenders (TED): Contract Awards & Winners](https://apify.com/dduck/eu-contract-awards) on your own Apify account.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Example workflow](#example-workflow) · [Output](#output) · [Cost](#cost) · [Good to know](#good-to-know) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

In n8n, open **Settings > Community Nodes**, select **Install** and enter `n8n-nodes-eu-contract-awards`. See the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) for other ways.

## Credentials

You need an [Apify](https://apify.com) account. The free plan is enough to try the node.

1. In Apify Console, open [Settings > API & Integrations](https://console.apify.com/settings/integrations) and copy your personal API token.
2. In n8n, create an **Apify API** credential and paste the token.

TED itself needs no account or key.

## Operations

**Contract Award: Get Many** gets the companies that won contracts in a period.

| Field | What it does |
| --- | --- |
| Published | Looks at the last days, or between two dates |
| Limit | Maximum number of winners to return for each input item |
| Buyer Countries | Countries of the public buyers |
| Industry (CPV Codes) | EU procurement categories: `72` is IT services, `45` construction, `33` medical equipment |
| Keywords | Words or phrases in the notice, in its own language |
| Minimum Contract Value | Leaves out smaller awards, and awards with no published value |
| Winner Countries | Countries of the winning companies |

The last five are optional filters. The node can also be used as a tool by an AI Agent.

## Example workflow

New IT contract winners in Germany and France, every morning:

1. **Schedule Trigger**, daily.
2. **EU Contract Awards** with Published `In the Last Days`, Days `1`, Buyer Countries `Germany` and `France`, and CPV Codes `72`.
3. **Google Sheets**, **HubSpot** or **Slack**, to save or announce each winner.

To try it, copy this and paste it onto the n8n canvas:

```json
{
  "nodes": [
    {
      "parameters": { "rule": { "interval": [{ "triggerAtHour": 8 }] } },
      "type": "n8n-nodes-base.scheduleTrigger",
      "typeVersion": 1.2,
      "position": [0, 0],
      "id": "0b0f5c1e-6f0a-4c39-9a55-3f1d5b1c0a01",
      "name": "Every morning"
    },
    {
      "parameters": {
        "daysBack": 1,
        "filters": { "buyerCountries": ["DEU", "FRA"], "cpvCodes": "72" }
      },
      "type": "n8n-nodes-eu-contract-awards.euContractAwards",
      "typeVersion": 1,
      "position": [220, 0],
      "id": "0b0f5c1e-6f0a-4c39-9a55-3f1d5b1c0a02",
      "name": "EU Contract Awards"
    }
  ],
  "connections": {
    "Every morning": {
      "main": [[{ "node": "EU Contract Awards", "type": "main", "index": 0 }]]
    }
  }
}
```

## Output

```json
{
  "winnerName": "SYNEXIE",
  "winnerCountry": "FRA",
  "winnerCity": "LA CIOTAT",
  "winnerRegistrationId": "44980746000067",
  "winnerSize": "sme",
  "awardValue": 2787278.7,
  "awardCurrency": "EUR",
  "lotsWon": ["LOT-0001", "LOT-0002", "LOT-0003", "LOT-0004"],
  "winnersInNotice": 1,
  "publicationNumber": "869296-2026"
}
```

Each item also has the buyer, notice title, CPV codes, publication date and a link to the official notice.

## Cost

The node is free. Apify charges your account for each winner returned, at the price on the [Actor page](https://apify.com/dduck/eu-contract-awards/pricing). **Limit** caps the number of winners for each input item.

## Good to know

- These are contracts that were already awarded, not open tenders.
- Award notices usually appear some weeks after the contract is signed.
- Many buyers do not publish the contract value. It is then empty, never guessed.
- When companies win together, `isConsortium` is true and `awardValue` is for the whole group. Do not add those items together.
- A winner can be a self-employed person, so follow your local privacy rules when you contact them.

## Compatibility

Tested with n8n 2.50.20. It needs no extra dependencies.

## Resources

- [Actor page and full documentation](https://apify.com/dduck/eu-contract-awards)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Report a problem](https://github.com/l-oppi/n8n-nodes-eu-contract-awards/issues)

Source: TED (Tenders Electronic Daily), © European Union. This node is independent and is not endorsed by the European Union, Apify or n8n.

## License

[MIT](LICENSE.md)

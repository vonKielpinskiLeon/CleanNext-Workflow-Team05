# CleanNext REST-Services (Camunda 7)

## Worker

These Node.js workers use the Camunda 7 External Task Client. They are separate processes; Camunda Run does not execute this JavaScript inside the engine.

### Setup

1. Install Node.js (project target: Node 26).
2. In this directory run `npm install`.
3. Copy `.env.example` to `.env` and set credentials. Never commit `.env`.
4. Start workers in separate terminals:
   - `node -r dotenv/config github-ticket-worker.js`
   - `node -r dotenv/config slack-notification-worker.js`

`CAMUNDA_BASE_URL` must point to the REST engine endpoint, normally `http://localhost:8080/engine-rest` when the worker runs on the same machine as Camunda Run. If the worker runs in another container/host, use the reachable host address (not `localhost`).

## BPMN binding required

Create executable Camunda External Service Tasks with these exact topics:

- `github-ticket-create` – creates a GitHub Issue. Reads `kundenName` or `unternehmen`, `auftragsNummer` / `vorgangsnummer`, `anliegenArt`, `beschreibung`, `einsatzDatum` / `nachreinigungTermin` / `wunschtermin`, and `gebaeudeadresse`.
- `slack-notify` – posts a Slack message. Reads available variables such as `kundenName`, `unternehmen`, `auftragsNummer`, `bewerberName`, `gewuenschtePosition`, `einstellen`, `geeignet`, `anliegenArt`, `einsatzDatum`, `nachreinigungTermin`, `wunschtermin`, `gespraechTermin`, and `eintrittsdatum`.

GitHub completion variables: `githubTicketId` (string), `githubTicketNumber` (number), `githubTicketUrl` (string).
Slack completion variables: `slackMessageTs`, `slackChannelId`.

## Suggested BPMN placement

- Service-Prozess: place `github-ticket-create` directly after the existing `servicefall-erstellen` task; then place `slack-notify` after ticket creation (or after the ticket task if no ticket is required on a branch).
- Recruiting-Prozess: place `slack-notify` on both outcome paths: after `Absage per Mail versenden` and after the existing `rpa_recruiting_einstellung` task. Preserve the existing RPA topic unchanged.
- Other processes: add `slack-notify` only where a real status/appointment update is required and the needed variables are present.

For each task set Implementation = External, Type = External, Topic = the exact topic above. Do not configure a Java class or delegate expression.

## Credentials and permissions

- GitHub token: repository access with Issues read/write permission.
- Slack bot token: `chat:write`; invite the bot to the destination channel and use its channel ID.
- Tokens belong only in local `.env`, never in BPMN, source files, screenshots, or Git.

## Test checklist

1. Start Camunda Run and confirm `GET /engine-rest/engine` responds.
2. Start both workers and confirm they subscribe without connection errors.
3. Deploy the BPMN containing the External Tasks.
4. Start a test process with representative variables.
5. Confirm the GitHub Issue exists and `githubTicketId`, `githubTicketNumber`, `githubTicketUrl` are present in Cockpit process variables.
6. Confirm the Slack message appears and `slackMessageTs` is present.

Live API tests require valid GitHub and Slack credentials and access to the configured repository/channel.

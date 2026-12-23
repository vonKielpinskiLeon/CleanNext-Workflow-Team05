'use strict';

// Camunda 7 External Task Worker: creates a GitHub Issue and stores its ID in Camunda.
const { Client, logger, Variables } = require('camunda-external-task-client-js');

const required = ['CAMUNDA_BASE_URL', 'GITHUB_TOKEN', 'GITHUB_OWNER', 'GITHUB_REPO'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}

const client = new Client({
  baseUrl: process.env.CAMUNDA_BASE_URL,
  use: logger,
  asyncResponseTimeout: 10000,
  workerId: process.env.CAMUNDA_WORKER_ID || 'cleannext-github-worker'
});

const first = (...values) => values.find(v => v !== undefined && v !== null && String(v).trim() !== '');
const asText = (value, fallback = 'Nicht angegeben') => value === undefined || value === null || value === '' ? fallback : String(value);

client.subscribe(process.env.GITHUB_TICKET_TOPIC || 'github-ticket-create', async ({ task, taskService }) => {
  try {
    const v = task.variables.getAll();
    const customer = first(v.kundenName, v.unternehmen, v.ansprechpartner, 'Unbekannter Kunde');
    const reference = first(v.auftragsNummer, v.vorgangsnummer, v.servicefallId, task.processInstanceId);
    const type = first(v.anliegenArt, v.ticketTyp, 'Serviceanfrage');
    const description = first(v.beschreibung, v.vorgangsbeschreibung, v.ergebnisMitteilung, 'Keine Beschreibung übergeben.');
    const due = first(v.einsatzDatum, v.nachreinigungTermin, v.wunschtermin);
    const address = first(v.gebaeudeadresse, v.einsatzadresse);

    const title = `[CleanNext] ${type} – ${customer} (${reference})`.slice(0, 250);
    const body = [
      '## Automatisch aus Camunda erstelltes Service-/Einsatzticket',
      `- **Kunde/Unternehmen:** ${asText(customer)}`,
      `- **Vorgangs-/Auftragsnummer:** ${asText(reference)}`,
      `- **Art des Anliegens:** ${asText(type)}`,
      `- **Einsatz-/Wunschtermin:** ${asText(due)}`,
      `- **Einsatzadresse:** ${asText(address)}`,
      `- **Camunda-Prozessinstanz:** ${task.processInstanceId}`,
      '', '## Beschreibung', asText(description)
    ].join('\n');

    const response = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(process.env.GITHUB_OWNER)}/${encodeURIComponent(process.env.GITHUB_REPO)}/issues`,

      {
        method: 'POST',
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title,
        body,
        labels: (process.env.GITHUB_LABELS || 'cleannext,service')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`GitHub API ${response.status}: ${data.message || JSON.stringify(data)}`);

    const vars = new Variables();
    vars.set('githubTicketId', String(data.id));
    vars.set('githubTicketNumber', data.number);
    vars.set('githubTicketUrl', data.html_url);
    await taskService.complete(task, vars);
    console.info(`GitHub issue #${data.number} created: ${data.html_url}`);
  } catch (error) {
    console.error('GitHub ticket worker failed:', error);
    await taskService.handleFailure(task, {
      errorMessage: error.message,
      errorDetails: error.stack,
      retries: Math.max(0, (task.retries ?? 3) - 1),
      retryTimeout: 30000
    });
  }
});

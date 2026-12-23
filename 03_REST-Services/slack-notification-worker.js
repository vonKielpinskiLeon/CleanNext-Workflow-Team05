'use strict';

require('dotenv').config();

// Camunda 7 External Task Worker: sends process-variable based Slack notifications.
const { Client, logger } = require('camunda-external-task-client-js');

for (const key of ['CAMUNDA_BASE_URL', 'SLACK_BOT_TOKEN', 'SLACK_CHANNEL_ID']) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}

const client = new Client({
  baseUrl: process.env.CAMUNDA_BASE_URL,
  use: logger,
  asyncResponseTimeout: 10000,
  workerId: process.env.CAMUNDA_WORKER_ID || 'cleannext-slack-worker'
});
const first = (...values) => values.find(v => v !== undefined && v !== null && String(v).trim() !== '');
const display = (v, fallback = 'nicht angegeben') => v === undefined || v === null || v === '' ? fallback : String(v);

client.subscribe(process.env.SLACK_NOTIFICATION_TOPIC || 'eingangsbestaetigung-versenden', async ({ task, taskService }) => {
  try {
    const v = task.variables.getAll();
    const applicant = first(v.bewerberName);
    const status = first(v.slackStatus, v.bewerberStatus,
      v.einstellen === true ? 'Einstellung beschlossen' :
      v.einstellen === false ? 'Bewerbung abgelehnt' :
      v.geeignet === true ? 'Zum Gespräch eingeladen' :
      v.geeignet === false ? 'Nicht geeignet' : undefined,
      v.anliegenArt ? `Serviceanfrage: ${v.anliegenArt}` : undefined,
      'Prozessstatus aktualisiert');
    const lines = [
      `*CleanNext – ${display(first(v.slackTitel, status), 'Prozessbenachrichtigung')}*`,
      applicant ? `• *Bewerber/in:* ${applicant}` : null,
      first(v.kundenName, v.unternehmen) ? `• *Kunde/Unternehmen:* ${first(v.kundenName, v.unternehmen)}` : null,
      first(v.auftragsNummer, v.vorgangsnummer) ? `• *Auftragsnummer:* ${first(v.auftragsNummer, v.vorgangsnummer)}` : null,
      first(v.gewuenschtePosition) ? `• *Position:* ${v.gewuenschtePosition}` : null,
      first(v.einsatzDatum, v.nachreinigungTermin, v.wunschtermin, v.gespraechTermin, v.eintrittsdatum) ? `• *Termin:* ${first(v.einsatzDatum, v.nachreinigungTermin, v.wunschtermin, v.gespraechTermin, v.eintrittsdatum)}` : null,
      `• *Status:* ${status}`,
      first(v.githubTicketUrl) ? `• *GitHub-Ticket:* ${v.githubTicketUrl}` : null,
      `• *Prozessinstanz:* ${task.processInstanceId}`
    ].filter(Boolean).join('\n');

    const response = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.SLACK_BOT_TOKEN}`, 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ channel: process.env.SLACK_CHANNEL_ID, text: lines, mrkdwn: true })
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(`Slack API error: ${data.error || response.status}`);

    const vars = task.variables;
    vars.set('slackMessageTs', data.ts);
    vars.set('slackChannelId', data.channel);
    await taskService.complete(task, vars);
    console.info(`Slack notification sent to ${data.channel}`);
  } catch (error) {
    console.error('Slack notification worker failed:', error);
    await taskService.handleFailure(task, {
      errorMessage: error.message,
      errorDetails: error.stack,
      retries: Math.max(0, (task.retries ?? 3) - 1),
      retryTimeout: 30000
    });
  }
});

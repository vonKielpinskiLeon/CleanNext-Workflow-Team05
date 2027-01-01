'use strict';

require('dotenv').config();

const { Client, logger, Variables } =
  require('camunda-external-task-client-js');

for (const key of [
  'CAMUNDA_BASE_URL',
  'SLACK_BOT_TOKEN',
  'SLACK_CHANNEL_ID'
]) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

const client = new Client({
  baseUrl: process.env.CAMUNDA_BASE_URL,
  use: logger,
  asyncResponseTimeout: 10000,
  workerId: 'cleannext-slack-worker'
});

const first = (...values) =>
  values.find(v => v !== undefined && v !== null && String(v).trim() !== '');

const handleSlackNotification = async ({ task, taskService }) => {

    try {
      const v = task.variables.getAll();

      // Verhindert erneuten Versand bei bereits gespeicherter Slack-ID.
      if (v.slackMessageTs) {
        console.log('Slack message already sent. Skipping duplicate.');
        await taskService.complete(task);
        return;
      }

      const status = first(
        v.slackStatus,
        v.bewerberStatus,
        v.anliegenArt ? `Serviceanfrage: ${v.anliegenArt}` : undefined,
        'Prozessstatus aktualisiert'
      );

      const lines = [
        `*CleanNext – ${status}*`,
        v.bewerberName && `• Bewerber/in: ${v.bewerberName}`,
        v.kundenName && `• Kunde: ${v.kundenName}`,
        v.auftragsNummer && `• Auftragsnummer: ${v.auftragsNummer}`,
        first(v.einsatzDatum, v.wunschtermin) &&
          `• Termin: ${first(v.einsatzDatum, v.wunschtermin)}`,
        `• Prozessinstanz: ${task.processInstanceId}`
      ].filter(Boolean).join('\n');

      const response = await fetch(
        'https://slack.com/api/chat.postMessage',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            channel: process.env.SLACK_CHANNEL_ID,
            text: lines,
            mrkdwn: true
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(`Slack API error: ${data.error || response.status}`);
      }

      const output = new Variables()
        .set('slackMessageTs', data.ts)
        .set('slackChannelId', data.channel);

      await taskService.complete(task, output);

      console.log('Slack notification sent successfully.');

    } catch (error) {
      console.error('Slack notification worker failed:', error);

      await taskService.handleFailure(task, {
        errorMessage: error.message,
        errorDetails: error.stack,
        retries: Math.max(0, (task.retries ?? 3) - 1),
        retryTimeout: 30000
      });
    }
};

client.subscribe('eingangsbestaetigung-versenden', handleSlackNotification);
client.subscribe('slack-notify', handleSlackNotification);



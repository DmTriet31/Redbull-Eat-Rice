startupLog(`Ready! Logged in as ${client.user.tag}`);
startupLog(`Serving ${client.guilds.cache.size} guild(s)`);
startupLog(`Loaded ${client.commands.size} commands`);

```js
import { Events } from "discord.js";
import { logger, startupLog } from "../utils/logger.js";
import config from "../config/application.js";
import { reconcileReactionRoleMessages } from "../services/reactionRoleService.js";
import {
  reconcileTicketPanels,
  reconcileVerificationPanels,
  reconcileReactionRolePanelHealth,
} from "../services/panelHealthService.js";
import { reconcileLevelRoles } from "../services/leveling/levelRoleSyncService.js";
import { initRiffyAfterReady } from "../services/music/riffySetup.js";

export default {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    try {
      // =========================
      // BOT PRESENCE ROTATION
      // =========================

      const presenceConfig = config.bot.presence;
      const activities = presenceConfig?.activities || [];
      const rotationInterval = presenceConfig?.rotationInterval || 15000;

      let activityIndex = 0;

      const updatePresence = async () => {
        if (activities.length === 0) return;

        await client.user.setPresence({
          status: presenceConfig.status || "online",
          activities: [activities[activityIndex]],
        });
      };

      if (activities.length > 0) {
        await updatePresence();

        startupLog(
          "Presence set: " + activities[activityIndex].name
        );
      } else {
        logger.warn("No bot presence activities configured.");
      }

      if (activities.length > 1) {
        if (client.presenceRotationTimer) {
          clearInterval(client.presenceRotationTimer);
        }

        client.presenceRotationTimer = setInterval(async () => {
          activityIndex = (activityIndex + 1) % activities.length;

          try {
            await updatePresence();

            logger.info(
              "Presence changed: " + activities[activityIndex].name
            );
          } catch (error) {
            logger.error("Presence rotation error:", error);
          }
        }, rotationInterval);

        client.presenceRotationTimer.unref?.();
      }

      // =========================
      // BOT STARTUP LOGS
      // =========================

      startupLog("Ready! Logged in as " + client.user.tag);
      startupLog("Serving " + client.guilds.cache.size + " guild(s)");
      startupLog("Loaded " + client.commands.size + " commands");

      // =========================
      // MUSIC INITIALIZATION
      // =========================

      if (client.config?.features?.music) {
        initRiffyAfterReady(client);
      }

      // =========================
      // REACTION ROLE RECONCILIATION
      // =========================

      const reconciliationSummary =
        await reconcileReactionRoleMessages(client);

      startupLog(
        "Reaction role reconciliation: scanned " +
        reconciliationSummary.scannedMessages +
        ", removed " +
        reconciliationSummary.removedMessages +
        ", errors " +
        reconciliationSummary.errors
      );

      // =========================
      // TICKET PANEL HEALTH
      // =========================

      const ticketPanelSummary =
        await reconcileTicketPanels(client);

      startupLog(
        "Ticket panel health: scanned " +
        ticketPanelSummary.scannedGuilds +
        ", healthy " +
        ticketPanelSummary.healthyPanels +
        ", deleted " +
        ticketPanelSummary.deletedPanels +
        ", missing channel " +
        ticketPanelSummary.missingChannels +
        ", recovered " +
        ticketPanelSummary.recoveredIds +
        ", errors " +
        ticketPanelSummary.errors
      );

      // =========================
      // VERIFICATION PANEL HEALTH
      // =========================

      const verificationPanelSummary =
        await reconcileVerificationPanels(client);

      startupLog(
        "Verification panel health: scanned " +
        verificationPanelSummary.scannedGuilds +
        ", healthy " +
        verificationPanelSummary.healthyPanels +
        ", deleted " +
        verificationPanelSummary.deletedPanels +
        ", missing channel " +
        verificationPanelSummary.missingChannels +
        ", recovered " +
        verificationPanelSummary.recoveredIds +
        ", errors " +
        verificationPanelSummary.errors
      );

      // =========================
      // REACTION ROLE PANEL HEALTH
      // =========================

      const reactionRolePanelSummary =
        await reconcileReactionRolePanelHealth(client);

      startupLog(
        "Reaction role panel health: scanned " +
        reactionRolePanelSummary.scannedPanels +
        ", healthy " +
        reactionRolePanelSummary.healthyPanels +
        ", deleted " +
        reactionRolePanelSummary.deletedPanels +
        ", missing channel " +
        reactionRolePanelSummary.missingChannels +
        ", recovered " +
        reactionRolePanelSummary.recoveredIds +
        ", errors " +
        reactionRolePanelSummary.errors
      );

      // =========================
      // LEVEL ROLE SYNC
      // =========================

      const levelRoleSummary =
        await reconcileLevelRoles(client);

      startupLog(
        "Level role sync: scanned " +
        levelRoleSummary.scannedGuilds +
        ", pruned " +
        levelRoleSummary.prunedRewardEntries +
        " stale rewards, re-awarded " +
        levelRoleSummary.rolesReAwarded +
        " roles, errors " +
        levelRoleSummary.errors
      );

    } catch (error) {
      logger.error("Error in ready event:", error);
    }
  },
};
```
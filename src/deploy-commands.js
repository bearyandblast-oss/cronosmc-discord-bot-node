import { existsSync } from "node:fs";
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

if (existsSync(".env")) {
  process.loadEnvFile();
}

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID) {
  throw new Error("Imposta DISCORD_TOKEN e CLIENT_ID nel file .env.");
}

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);
const route = GUILD_ID
  ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
  : Routes.applicationCommands(CLIENT_ID);

await rest.put(route, { body: commands });
console.log(
  GUILD_ID
    ? `Comandi registrati nel server ${GUILD_ID}.`
    : "Comandi globali registrati; la propagazione può richiedere tempo.",
);

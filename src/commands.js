import {
  ApplicationCommandOptionType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("rules")
    .setDescription("Leggi il regolamento di CRONOSMC."),
  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Banna un utente dal server.")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("Utente da bannare.")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("motivo")
        .setDescription("Motivo del ban.")
        .setRequired(true)
        .setMaxLength(400),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder()
    .setName("ticket-panel")
    .setDescription("Pubblica il pannello per aprire un ticket.")
    .addChannelOption((option) =>
      option
        .setName("canale")
        .setDescription("Canale in cui pubblicare il pannello.")
        .setRequired(true),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
].map((command) => command.toJSON());


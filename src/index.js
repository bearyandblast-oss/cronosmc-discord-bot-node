import { existsSync } from "node:fs";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { RULE_PAGES } from "./rules.js";

if (existsSync(".env")) {
  process.loadEnvFile();
}

const {
  DISCORD_TOKEN,
  SUPPORT_ROLE_ID,
  TICKET_CATEGORY_ID,
} = process.env;

if (!DISCORD_TOKEN) {
  throw new Error("Imposta DISCORD_TOKEN nel file .env.");
}

const COLORS = {
  brand: 0x7c3aed,
  success: 0x22c55e,
  danger: 0xef4444,
  warning: 0xf59e0b,
};

const TICKET_TYPES = {
  discord: {
    label: "Supporto Discord",
    emoji: "💬",
    description: "Ruoli, canali, accesso, bot, vocali e problemi Discord",
    firstField: "Area del Discord",
    firstPlaceholder: "Ruoli, canali, vocali, accesso, bot…",
  },
  survival: {
    label: "Supporto Survival",
    emoji: "🌲",
    description: "Claim, build, oggetti, bug e problemi Survival",
    firstField: "Nickname Minecraft",
    firstPlaceholder: "Il tuo nickname in gioco",
  },
  lifesteal: {
    label: "Supporto LifeSteal",
    emoji: "❤️",
    description: "Cuori, PvP, raid, bug e problemi LifeSteal",
    firstField: "Nickname Minecraft",
    firstPlaceholder: "Il tuo nickname in gioco",
  },
  store: {
    label: "Store e acquisti",
    emoji: "🛒",
    description: "Acquisti, rank e pagamenti (mai inviare dati bancari)",
    firstField: "Nickname Minecraft",
    firstPlaceholder: "Il nickname dell'account interessato",
  },
  report: {
    label: "Segnalazione giocatore",
    emoji: "🚨",
    description: "Segnala comportamenti scorretti o violazioni",
    firstField: "Modalità e nickname",
    firstPlaceholder: "Survival/LifeSteal e nickname in gioco",
  },
  bug: {
    label: "Bug o cheater",
    emoji: "🐛",
    description: "Invia una segnalazione con dettagli o prove",
    firstField: "Modalità e nickname",
    firstPlaceholder: "Survival/LifeSteal e nickname in gioco",
  },
  appeal: {
    label: "Richiesta di revisione",
    emoji: "⚖️",
    description: "Chiedi allo staff di rivedere una sanzione",
    firstField: "Nickname Minecraft",
    firstPlaceholder: "Il nickname sanzionato",
  },
};

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

function makeRulesEmbed(page) {
  const { title, description } = RULE_PAGES[page];
  return new EmbedBuilder()
    .setColor(COLORS.brand)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: `CRONOSMC • Regolamento ${page + 1}/${RULE_PAGES.length} • Leggilo e rispettalo` })
    .setTimestamp();
}

function makeRulesControls(page, userId) {
  const previous = new ButtonBuilder()
    .setCustomId(`rules:page:${page - 1}:${userId}`)
    .setLabel("Precedente")
    .setEmoji("◀️")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(page === 0);
  const next = new ButtonBuilder()
    .setCustomId(`rules:page:${page + 1}:${userId}`)
    .setLabel("Successiva")
    .setEmoji("▶️")
    .setStyle(ButtonStyle.Primary)
    .setDisabled(page === RULE_PAGES.length - 1);
  return [new ActionRowBuilder().addComponents(previous, next)];
}

function makeTicketPanel() {
  const embed = new EmbedBuilder()
    .setColor(COLORS.brand)
    .setTitle("🎫・CENTRO ASSISTENZA CRONOSMC")
    .setDescription(
      "Benvenuto nel **Centro Assistenza CRONOSMC**!\n\n" +
        "Seleziona dal menu la categoria giusta: ti faremo qualche domanda e apriremo un canale **privato** visibile solo a te e allo staff.\n\n" +
        "💬・**Discord** — ruoli, canali, vocali, accesso e bot\n" +
        "🌲・**Survival** — claim, build e problemi di gioco\n" +
        "❤️・**LifeSteal** — cuori, PvP, raid e problemi di gioco\n" +
        "🛒・**Store** — acquisti e rank\n" +
        "🚨・**Segnalazioni** — giocatori, bug o cheater\n" +
        "⚖️・**Revisioni** — richiesta di revisione sanzione"
    )
    .setFooter({ text: "CRONOSMC • Un ticket aperto alla volta • Non inviare password o dati di pagamento" });

  const menu = new StringSelectMenuBuilder()
    .setCustomId("ticket:open")
    .setPlaceholder("Scegli il supporto di cui hai bisogno…")
    .addOptions(
      ...Object.entries(TICKET_TYPES).map(([value, ticket]) => ({
        label: ticket.label,
        value,
        emoji: ticket.emoji,
        description: ticket.description,
      })),
    );

  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(menu)],
  };
}

function makeTicketModal(ticketType) {
  const ticket = TICKET_TYPES[ticketType];
  const modal = new ModalBuilder()
    .setCustomId(`ticket:submit:${ticketType}`)
    .setTitle(`Ticket • ${ticket.label}`.slice(0, 45));

  const firstInput = new TextInputBuilder()
    .setCustomId("context")
    .setLabel(ticket.firstField)
    .setPlaceholder(ticket.firstPlaceholder)
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);
  const detailsInput = new TextInputBuilder()
    .setCustomId("details")
    .setLabel("Spiega la richiesta allo staff")
    .setPlaceholder("Cosa è successo? Aggiungi i dettagli utili, senza password o dati personali.")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(1000);
  const evidenceInput = new TextInputBuilder()
    .setCustomId("evidence")
    .setLabel("Prove o link (facoltativo)")
    .setPlaceholder("Link a screenshot/video o altri dettagli. Mai password o dati di pagamento.")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(500);

  modal.addComponents(
    new ActionRowBuilder().addComponents(firstInput),
    new ActionRowBuilder().addComponents(detailsInput),
    new ActionRowBuilder().addComponents(evidenceInput),
  );
  return modal;
}

function makeNotice(title, description, color = COLORS.brand) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: "CRONOSMC • Centro assistenza" })
    .setTimestamp();
}

function makeTicketWelcome(user, ticketType, context, details, evidence) {
  const ticket = TICKET_TYPES[ticketType];
  const embed = new EmbedBuilder()
    .setColor(COLORS.brand)
    .setTitle(`${ticket.emoji}・${ticket.label}`)
    .setDescription(`Ciao ${user}, lo staff ha ricevuto la tua richiesta. Ti risponderà qui appena possibile.`)
    .addFields(
      { name: ticket.firstField, value: context, inline: true },
      { name: "Categoria", value: ticket.label, inline: true },
      { name: "Dettagli della richiesta", value: details },
      { name: "Prove o link", value: evidence || "Non forniti." },
    )
    .setFooter({ text: "CRONOSMC Support • Non condividere password o dati di pagamento" })
    .setTimestamp();

  const closeButton = new ButtonBuilder()
    .setCustomId("ticket:close")
    .setLabel("Chiudi ticket")
    .setEmoji("🔒")
    .setStyle(ButtonStyle.Secondary);

  return {
    content: `<@${user.id}> <@&${SUPPORT_ROLE_ID}>`,
    allowedMentions: { users: [user.id], roles: [SUPPORT_ROLE_ID] },
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(closeButton)],
  };
}

async function openTicket(interaction, ticketType) {
  await interaction.deferReply({ ephemeral: true });

  if (!SUPPORT_ROLE_ID) {
    await interaction.editReply({
      embeds: [makeNotice("⚙️・Sistema ticket non configurato", "Manca `SUPPORT_ROLE_ID` nel file `.env`.", COLORS.warning)],
    });
    return;
  }

  const supportRole = await interaction.guild.roles.fetch(SUPPORT_ROLE_ID);
  if (!supportRole) {
    await interaction.editReply({
      embeds: [makeNotice("⚙️・Ruolo staff non trovato", "Controlla che `SUPPORT_ROLE_ID` contenga l'ID del ruolo staff di questo server.", COLORS.warning)],
    });
    return;
  }

  const existingTicket = interaction.guild.channels.cache.find(
    (channel) =>
      channel.type === ChannelType.GuildText &&
      channel.topic?.includes(`ticket-owner:${interaction.user.id}`) &&
      !channel.topic.includes("ticket-status:closed"),
  );
  if (existingTicket) {
    await interaction.editReply({
      embeds: [makeNotice("🎫・Hai già un ticket aperto", `Continua la conversazione qui: ${existingTicket}`)],
    });
    return;
  }

  const categoryId = TICKET_CATEGORY_ID || undefined;
  if (categoryId) {
    const category = await interaction.guild.channels.fetch(categoryId);
    if (!category || category.type !== ChannelType.GuildCategory) {
      await interaction.editReply({
        embeds: [makeNotice("⚙️・Categoria ticket non trovata", "Controlla che `TICKET_CATEGORY_ID` sia l'ID di una categoria del server.", COLORS.warning)],
      });
      return;
    }
  }

  const ticket = TICKET_TYPES[ticketType];
  if (!ticket) {
    await interaction.editReply({
      embeds: [makeNotice("⚠️・Categoria non valida", "Riapri il pannello e seleziona una categoria valida.", COLORS.warning)],
    });
    return;
  }

  const context = interaction.fields.getTextInputValue("context").trim();
  const details = interaction.fields.getTextInputValue("details").trim();
  const evidence = interaction.fields.getTextInputValue("evidence").trim();
  const channel = await interaction.guild.channels.create({
    name: `ticket-${ticketType}-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 90),
    type: ChannelType.GuildText,
    ...(categoryId ? { parent: categoryId } : {}),
    topic: `ticket-owner:${interaction.user.id} • ticket-type:${ticketType}`,
    permissionOverwrites: [
      {
        id: interaction.guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks,
        ],
      },
      {
        id: supportRole.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.ManageMessages,
        ],
      },
      {
        id: interaction.guild.members.me.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.EmbedLinks,
        ],
      },
    ],
  });

  await channel.send(makeTicketWelcome(interaction.user, ticketType, context, details, evidence));
  await interaction.editReply({
    embeds: [makeNotice("✅・Ticket creato", `La tua richiesta **${ticket.label}** è pronta: ${channel}\n\nLo staff è stato avvisato. Puoi aggiungere altri dettagli direttamente nel ticket.`, COLORS.success)],
  });
}

async function closeTicket(interaction) {
  await interaction.deferUpdate();

  const ownerId = interaction.channel.topic?.match(/ticket-owner:(\d+)/)?.[1];
  if (!ownerId) {
    await interaction.followUp({
      embeds: [makeNotice("⚠️・Ticket non riconosciuto", "Questo canale non sembra essere un ticket CRONOSMC.", COLORS.warning)],
      ephemeral: true,
    });
    return;
  }

  const isOwner = interaction.user.id === ownerId;
  const member = await interaction.guild.members.fetch(interaction.user.id);
  const isSupport =
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
    (SUPPORT_ROLE_ID && member.roles.cache.has(SUPPORT_ROLE_ID));
  if (!isOwner && !isSupport) {
    await interaction.followUp({
      embeds: [makeNotice("🔒・Non puoi chiudere questo ticket", "Solo chi ha aperto il ticket o lo staff può chiuderlo.", COLORS.warning)],
      ephemeral: true,
    });
    return;
  }

  await interaction.channel.permissionOverwrites.edit(ownerId, {
    deny: [PermissionFlagsBits.SendMessages],
  });
  await interaction.channel.setTopic(`${interaction.channel.topic} • ticket-status:closed`);
  await interaction.channel.setName(`chiuso-${interaction.channel.name}`.slice(0, 100));
  await interaction.editReply({
    embeds: [makeNotice("🔒・Ticket chiuso", "La conversazione è stata chiusa. Lo staff può ancora consultarla.")],
    components: [],
  });
}

client.once("ready", () => {
  console.log(`CRONOSMC Bot online come ${client.user.tag}`);
});

client.on("interactionCreate", async (interaction) => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "rules") {
      await interaction.reply({
        embeds: [makeRulesEmbed(0)],
        components: makeRulesControls(0, interaction.user.id),
        ephemeral: true,
      });
      return;
    }

    if (interaction.commandName === "ban") {
      await interaction.deferReply({ ephemeral: true });
      const user = interaction.options.getUser("utente", true);
      const reason = interaction.options.getString("motivo", true).trim();
      const botMember = interaction.guild.members.me;

      if (!botMember?.permissions.has(PermissionFlagsBits.BanMembers)) {
        await interaction.editReply({
          embeds: [makeNotice("⛔・Permesso mancante", "Non posso bannare: assegna al bot il permesso **Bannare membri**.", COLORS.warning)],
        });
        return;
      }

      const member = await interaction.guild.members.fetch(user.id).catch((error) => {
        if (error.code === 10007) return null;
        throw error;
      });
      if (member && !member.bannable) {
        await interaction.editReply({
          embeds: [makeNotice("⛔・Gerarchia ruoli", "Non posso bannare questo membro: il suo ruolo è pari o superiore al mio.", COLORS.warning)],
        });
        return;
      }

      await interaction.guild.members.ban(user, { reason });
      const embed = new EmbedBuilder()
        .setColor(COLORS.danger)
        .setTitle("🔨  Ban eseguito")
        .setDescription(`**Utente:** ${user.tag}\n**Motivo:** ${reason}`)
        .setFooter({ text: `Moderazione CRONOSMC • Richiesto da ${interaction.user.tag}` })
        .setTimestamp();
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (interaction.commandName === "ticket-panel") {
      await interaction.deferReply({ ephemeral: true });
      const channel = interaction.options.getChannel("canale", true);
      if (channel.type !== ChannelType.GuildText) {
        await interaction.editReply({
          embeds: [makeNotice("⚠️・Canale non valido", "Scegli un canale testuale del server.", COLORS.warning)],
        });
        return;
      }
      await channel.send(makeTicketPanel());
      await interaction.editReply({
        embeds: [makeNotice("✅・Pannello pubblicato", `Il pannello di assistenza è online in ${channel}.`, COLORS.success)],
      });
    }
    return;
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "ticket:open") {
    const ticketType = interaction.values[0];
    if (!TICKET_TYPES[ticketType]) {
      await interaction.reply({
        embeds: [makeNotice("⚠️・Categoria non valida", "Riapri il pannello e seleziona una categoria valida.", COLORS.warning)],
        ephemeral: true,
      });
      return;
    }
    await interaction.showModal(makeTicketModal(ticketType));
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith("ticket:submit:")) {
    const ticketType = interaction.customId.slice("ticket:submit:".length);
    await openTicket(interaction, ticketType);
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith("rules:page:")) {
    const [, , pageValue, ownerId] = interaction.customId.split(":");
    if (ownerId !== interaction.user.id) {
      await interaction.reply({
        embeds: [makeNotice("📜・Regolamento personale", "Usa `/rules` per aprire il tuo regolamento privato.", COLORS.warning)],
        ephemeral: true,
      });
      return;
    }

    const page = Number(pageValue);
    if (!Number.isInteger(page) || page < 0 || page >= RULE_PAGES.length) {
      await interaction.reply({
        embeds: [makeNotice("⚠️・Pagina non valida", "Riapri il regolamento con `/rules`.", COLORS.warning)],
        ephemeral: true,
      });
      return;
    }
    await interaction.update({
      embeds: [makeRulesEmbed(page)],
      components: makeRulesControls(page, interaction.user.id),
    });
    return;
  }

  if (interaction.isButton() && interaction.customId === "ticket:close") {
    await closeTicket(interaction);
  }
});

client.login(DISCORD_TOKEN);

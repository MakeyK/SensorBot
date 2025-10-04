async function executeUserInfo(message, content, { getStatusText, getActivePlatform, createWideEmbed, formatDate }) {
    let targetMember = message.member;

    if (message.mentions.members.size > 0) {
        targetMember = message.mentions.members.first();
    } else {
        const args = content.split(' ');
        if (args[1]) {
            try {
                const member = await message.guild.members.fetch(args[1].replace(/[<@!>]/g, ''));
                if (member) targetMember = member;
            } catch (error) {}
        }
    }

    const presence = targetMember.presence;
    const status = getStatusText(presence?.status || 'offline');
    const platformInfo = getActivePlatform(presence);

    const embed = createWideEmbed()
        .setTitle(`👀 Полная информация • ${targetMember.user.username}`)
        .setThumbnail(targetMember.user.displayAvatarURL())
        .addFields(
            { name: '👤 Имя пользователя', value: targetMember.user.tag, inline: true },
            { name: '🆔 ID', value: targetMember.user.id, inline: true },
            { name: '🎮 Статус', value: status, inline: true },
            { name: '🌐 Активная платформа', value: platformInfo, inline: true },
            { name: '🗓️ Аккаунт создан', value: formatDate(targetMember.user.createdTimestamp), inline: true },
            { name: '📅 На сервере с', value: formatDate(targetMember.joinedTimestamp), inline: true }
        )
        .setColor(0x5865F2)
        .setFooter({ text: `Запрошено ${message.author.tag}` });

    return message.reply({ embeds: [embed] });
}

module.exports = { executeUserInfo };
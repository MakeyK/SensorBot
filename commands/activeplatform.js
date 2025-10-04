async function executeActivePlatform(message, content, { getStatusText, getActivePlatform, getDetailedPlatforms, createWideEmbed }) {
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
        .setTitle('🌐 Активная платформа пользователя')
        .setDescription(`**${targetMember.user.tag}**`)
        .setThumbnail(targetMember.user.displayAvatarURL())
        .addFields(
            { name: '🎯 Активная платформа', value: platformInfo, inline: true },
            { name: '📱 Все устройства', value: getDetailedPlatforms(presence), inline: true },
            { name: '🎮 Статус', value: status, inline: true }
        )
        .setColor(0x00FF00);

    return message.reply({ embeds: [embed] });
}

module.exports = { executeActivePlatform };
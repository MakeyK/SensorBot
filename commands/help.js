function executeHelp(message, { createWideEmbed }) {
    const embed = createWideEmbed()
        .setTitle('🛠️ Доступные команды')
        .setDescription('Полный список команд бота для мониторинга пользователей')
        .addFields(
            { name: '🔍 /scan [@user]', value: 'Сканировать профиль на запрещенный контент', inline: false },
            { name: '👤 /userinfo [@user]', value: 'Полная информация о пользователе', inline: false },
            { name: '🌐 /activeplatform [@user]', value: 'Активная платформа пользователя', inline: false }
        )
        .setFooter({ text: 'Используйте @упоминание для сканирования других пользователей' })
        .setColor(0x5865F2);

    return message.reply({ embeds: [embed] });
}

module.exports = { executeHelp };
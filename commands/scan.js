async function executeScan(message, content, { scanUserProfile, createWideEmbed, formatDate, getProfileBio }) {
    let targetMember = message.member;
    let targetUser = message.author;

    if (message.mentions.members.size > 0) {
        targetMember = message.mentions.members.first();
        targetUser = targetMember.user;
    } else {
        const args = content.split(' ');
        if (args[1]) {
            try {
                const member = await message.guild.members.fetch(args[1].replace(/[<@!>]/g, ''));
                if (member) {
                    targetMember = member;
                    targetUser = member.user;
                }
            } catch (error) {
                return message.reply('❌ Пользователь не найден!');
            }
        }
    }

    const scanResult = scanUserProfile(targetUser, targetMember);
    const bio = getProfileBio(targetMember);
    
    const embed = createWideEmbed()
        .setTitle(`🔍 Сканирование профиля ${targetUser.username}`)
        .setThumbnail(targetUser.displayAvatarURL())
        .setDescription(scanResult.isSuspicious ? 
            `**Обнаружены подозрительные элементы!**` : 
            `**Профиль чист!**`)
        .setColor(scanResult.isSuspicious ? 0xFF0000 : 0x00FF00);

    const userInfo = [
        `**Имя пользователя:** ${targetUser.username}`,
        // `**Тег:** #${targetUser.discriminator}`,
        `**Глобальное имя:** ${targetUser.globalName || 'Не установлено'}`,
        `**Ник на сервере:** ${targetMember.nickname || 'Не установлен'}`,
        // `**Описание профиля:** ${bio ? `"${bio}"` : 'Не установлено'}`,
        `**Аккаунт создан:** ${formatDate(targetUser.createdTimestamp)}`
    ].join('\n');

    embed.addFields(
        { 
            name: '📊 Информация о профиле', 
            value: userInfo,
            inline: false 
        }
    );

    if (scanResult.isSuspicious) {
        embed.addFields(
            { 
                name: `🚨 Уровень опасности: ${scanResult.dangerLevel}`, 
                value: `**Найдено нарушений:** ${scanResult.warnings.length}`,
                inline: true 
            }
            // { 
            //     name: '🔎 Обнаруженные категории', 
            //     value: scanResult.categories.slice(0, 3).map(cat => `• ${cat}`).join('\n') || 'Не указано',
            //     inline: true 
            // }
        );

        const warningText = scanResult.warnings.slice(0, 8).join('\n');
        embed.addFields(
            { 
                name: '📋 Предупреждения', 
                value: warningText.length > 1024 ? warningText.substring(0, 1020) + '...' : warningText,
                inline: false 
            }
        );
    } else {
        embed.addFields(
            { 
                name: '✅ Результат проверки', 
                value: 'Все проверенные поля профиля не содержат запрещенного контента\n',
                inline: false 
            }
        );
    }

    // embed.addFields({
    //     name: 'ℹ️ Информация о проверке',
    //     value: 'Все проверки выполняются без учета регистра (проверяются как заглавные, так и строчные буквы)',
    //     inline: false
    // });

    embed.setFooter({ 
        text: `Сканирование выполнено • Всего проверок: ${scanResult.totalChecks}` 
    });

    return message.reply({ embeds: [embed] });
}

module.exports = { executeScan };
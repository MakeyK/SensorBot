const { Client, GatewayIntentBits, EmbedBuilder, ActivityType, Collection } = require('discord.js');
require('dotenv').config()

const { BANNED_CATEGORIES } = require('./banned-categories.js');
const { BANNED_INSULTS } = require('./banned-words-extended.js');
const { BANNED_SYMBOLS } = require('./banned-symbols.js');
const { BANNED_GROUPS } = require('./banned-groups.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildPresences
    ]
});

const commands = new Collection();
const commandList = [
    { name: '/help', description: 'Список всех команд и как использовать бота' },
    { name: '/userinfo', description: 'Полная информация о пользователе' },
    { name: '/activeplatform', description: 'Активная платформа пользователя' },
    { name: '/scan', description: 'Сканировать профиль пользователя на запретки' }
];

commandList.forEach(cmd => {
    commands.set(cmd.name.toLowerCase(), cmd);
});

const ALL_BANNED_ITEMS = [
    ...BANNED_SYMBOLS,
    ...BANNED_GROUPS,
    ...BANNED_INSULTS,
    ...Object.values(BANNED_CATEGORIES).flat()
];

function scanUserProfile(user, member) {
    const warnings = [];
    const foundItems = [];
    const categories = new Set();

    ALL_BANNED_ITEMS.forEach(word => {
        const userText = user.username.toLowerCase();
        if (userText.includes(word.toLowerCase())) {
            warnings.push(`🚫 Запретное слово в имени: "${word}"`);
            foundItems.push(word);
            addCategory(word, categories);
        }
    });

    ALL_BANNED_ITEMS.forEach(word => {
        const userTag = user.tag.toLowerCase();
        if (userTag.includes(word.toLowerCase())) {
            warnings.push(`🚫 Запретное слово в теге: "${word}"`);
            foundItems.push(word);
            addCategory(word, categories);
        }
    });

    if (member.nickname) {
        ALL_BANNED_ITEMS.forEach(word => {
            const nickname = member.nickname.toLowerCase();
            if (nickname.includes(word.toLowerCase())) {
                warnings.push(`🚫 Запретное слово в нике: "${word}"`);
                foundItems.push(word);
                addCategory(word, categories);
            }
        });
    }

    if (member.presence) {
        member.presence.activities.forEach(activity => {
            if (activity.state) {
                ALL_BANNED_ITEMS.forEach(word => {
                    const state = activity.state.toLowerCase();
                    if (state.includes(word.toLowerCase())) {
                        warnings.push(`🚫 Запретное слово в статусе: "${word}"`);
                        foundItems.push(word);
                        addCategory(word, categories);
                    }
                });
            }
            
            if (activity.details) {
                ALL_BANNED_ITEMS.forEach(word => {
                    const details = activity.details.toLowerCase();
                    if (details.includes(word.toLowerCase())) {
                        warnings.push(`🚫 Запретное слово в активности: "${word}"`);
                        foundItems.push(word);
                        addCategory(word, categories);
                    }
                });
            }
        });
    }
    
    return {
        warnings: warnings,
        foundItems: [...new Set(foundItems)],
        categories: [...categories],
        dangerLevel: warnings.length > 5 ? 'HIGH' : warnings.length > 2 ? 'MEDIUM' : 'LOW',
        isSuspicious: warnings.length > 0
    };
}

function addCategory(word, categoriesSet) {
    const wordLower = word.toLowerCase();

    for (const [category, words] of Object.entries(BANNED_CATEGORIES)) {
        if (words.some(w => w.toLowerCase() === wordLower)) {
            categoriesSet.add(category);
            return;
        }
    }

    if (BANNED_INSULTS.some(w => w.toLowerCase() === wordLower)) {
        categoriesSet.add('INSULTS');
        return;
    }

    if (BANNED_SYMBOLS.some(w => w.toLowerCase() === wordLower)) {
        categoriesSet.add('SYMBOLS');
        return;
    }
    
    if (BANNED_GROUPS.some(w => w.toLowerCase() === wordLower)) {
        categoriesSet.add('GROUPS');
        return;
    }
    
    categoriesSet.add('OTHER');
}

function getDetailedPlatforms(presence) {
    if (!presence || !presence.clientStatus) return 'Неактивен';
    const statuses = presence.clientStatus;
    const platforms = [];
    if (statuses.web) platforms.push('🌐 Веб-браузер');
    if (statuses.desktop) platforms.push('💻 Компьютер');
    if (statuses.mobile) platforms.push('📱 Телефон');
    return platforms.length > 0 ? platforms.join(' | ') : 'Неактивен';
}

function getActivePlatform(presence) {
    if (!presence || !presence.clientStatus) return 'Неактивен';
    const statuses = presence.clientStatus;
    const platformPriority = ['web', 'desktop', 'mobile'];
    for (const platform of platformPriority) {
        if (statuses[platform]) {
            switch (platform) {
                case 'web': return '🌐 Веб-браузер';
                case 'desktop': return '💻 Компьютер';
                case 'mobile': return '📱 Телефон';
            }
        }
    }
    return '❓ Неактивен';
}

function getStatusText(status) {
    const statusMap = {
        'online': '🟢 В сети', 'idle': '🌙 Не активен', 'dnd': '⛔ Не беспокоить',
        'offline': '⚫ Офлайн', 'invisible': '👻 Невидимый'
    };
    return statusMap[status] || '⚫ Офлайн';
}

function formatDate(timestamp) {
    const date = new Date(timestamp);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${day}.${month}.${year} в ${hours}:${minutes}`;
}

function createWideEmbed() {
    return new EmbedBuilder()
        .setColor(0x0099ff)
        .setTimestamp();
}

client.once('ready', () => {
    console.log(`Бот ${client.user.tag} успешно запущен!`);
    console.log(`На ${client.guilds.cache.size} серверах`);
    console.log(`Загружено запреток: ${ALL_BANNED_ITEMS.length} слов/символов`);

    client.user.setPresence({
        activities: [{ name: 'Я молодец! 👀', type: ActivityType.Watching }],
        status: 'online'
    });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const content = message.content.trim();
    
    if (content === '/help') {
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

    if (content.startsWith('/scan')) {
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
        
        const embed = createWideEmbed()
            .setTitle(`🔍 Сканирование профиля ${targetUser.username}`)
            .setThumbnail(targetUser.displayAvatarURL())
            .setDescription(scanResult.isSuspicious ? 
                `⚠️ **Обнаружены подозрительные элементы!**` : 
                `✅ **Профиль чист!**`)
            .setColor(scanResult.isSuspicious ? 0xFF0000 : 0x00FF00);

        embed.addFields(
            { 
                name: '📊 Основная информация', 
                value: `**Имя:** ${targetUser.tag}\n**ID:** ${targetUser.id}\n**Аккаунт создан:** ${formatDate(targetUser.createdTimestamp)}`,
                inline: false 
            }
        );

        if (scanResult.isSuspicious) {
            embed.addFields(
                { 
                    name: `🚨 Уровень опасности: ${scanResult.dangerLevel}`, 
                    value: `**Найдено нарушений:** ${scanResult.warnings.length}\n**Категории:** ${scanResult.categories.join(', ')}`,
                    inline: true 
                },
                { 
                    name: '🔎 Обнаруженные элементы', 
                    value: scanResult.foundItems.slice(0, 8).map(item => `• ${item}`).join('\n') || 'Не указано',
                    inline: true 
                }
            );

            const warningText = scanResult.warnings.slice(0, 6).join('\n');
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
                    value: 'Профиль пользователя не содержит запрещенного контента',
                    inline: false 
                }
            );
        }

        embed.setFooter({ 
            text: `Сканирование выполнено • Всего проверок: ${ALL_BANNED_ITEMS.length}` 
        });

        return message.reply({ embeds: [embed] });
    }

    if (content.startsWith('/userinfo') || content.startsWith('/activeplatform')) {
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

        if (content.startsWith('/activeplatform')) {
            const embed = createWideEmbed()
                .setTitle('🌐 Активная платформа пользователя')
                .setDescription(`**${targetMember.user.tag}**`)
                .setThumbnail(targetMember.user.displayAvatarURL())
                .addFields(
                    { name: '🎯 Активная платформа', value: platformInfo, inline: true },
                    { name: '📱 Все устройства', value: getDetailedPlatforms(presence), inline: true },
                    { name: '🟢 Статус', value: status, inline: true }
                )
                .setColor(0x00FF00);

            return message.reply({ embeds: [embed] });
        } else {
            const embed = createWideEmbed()
                .setTitle(`👤 Полная информация • ${targetMember.user.username}`)
                .setThumbnail(targetMember.user.displayAvatarURL())
                .addFields(
                    { name: 'Имя пользователя', value: targetMember.user.tag, inline: true },
                    { name: 'ID', value: targetMember.user.id, inline: true },
                    { name: 'Статус', value: status, inline: true },
                    { name: 'Активная платформа', value: platformInfo, inline: true },
                    { name: 'Аккаунт создан', value: formatDate(targetMember.user.createdTimestamp), inline: true },
                    { name: 'На сервере с', value: formatDate(targetMember.joinedTimestamp), inline: true }
                )
                .setColor(0x5865F2)
                .setFooter({ text: `Запрошено ${message.author.tag}` });

            return message.reply({ embeds: [embed] });
        }
    }

    if (content.startsWith('/') && content.length > 1) {
        const inputCommand = content.split(' ')[0];
        if (!commands.has(inputCommand.toLowerCase())) {
            const embed = createWideEmbed()
                .setTitle('❌ Команда не найдена')
                .setDescription(`Команда **${inputCommand}** не существует.`)
                .addFields({
                    name: '📋 Доступные команды',
                    value: commands.map(cmd => `• **${cmd.name}** - ${cmd.description}`).join('\n'),
                    inline: false
                })
                .setColor(0xFF0000);
            
            await message.reply({ embeds: [embed] });
        }
    }
});

client.on('error', (error) => {
    console.error('Ошибка Discord.js:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Необработанная ошибка:', error);
});

client.login(process.env.DISCORD_TOKEN);
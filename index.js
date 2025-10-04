const { Client, GatewayIntentBits, ActivityType, Collection, EmbedBuilder } = require('discord.js');
require('dotenv').config();

const { BANNED_CATEGORIES } = require('./banned/banned-categories.js');
const { BANNED_INSULTS } = require('./banned/banned-words-extended.js');
const { BANNED_SYMBOLS } = require('./banned/banned-symbols.js');
const { BANNED_GROUPS } = require('./banned/banned-groups.js');

const { executeHelp } = require('./commands/help');
const { executeScan } = require('./commands/scan');
const { executeUserInfo } = require('./commands/userinfo');
const { executeActivePlatform } = require('./commands/activeplatform');

const ALL_BANNED_ITEMS = [
    ...BANNED_SYMBOLS,
    ...BANNED_GROUPS,
    ...BANNED_INSULTS,
    ...Object.values(BANNED_CATEGORIES).flat()
];

function createEmbed(color = 0x0099ff) {
    return new EmbedBuilder()
        .setColor(color)
        .setTimestamp();
}

function createWideEmbed() {
    return createEmbed(0x0099ff);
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

function getProfileBio(member) {
    if (!member.presence) return null;
    
    const customActivity = member.presence.activities.find(activity => 
        activity.type === 'CUSTOM' && activity.state
    );
    
    return customActivity ? customActivity.state : null;
}

function scanUserProfile(user, member) {
    const warnings = [];
    const foundItems = [];
    const categories = new Set();

    function checkText(text, fieldName) {
        if (!text) return;
        
        const textLower = text.toLowerCase();
        
        ALL_BANNED_ITEMS.forEach(word => {
            const wordLower = word.toLowerCase();
            if (textLower.includes(wordLower)) {
                warnings.push(`🚫 Запретное слово в ${fieldName}: "${word}"`);
                foundItems.push(word);
                addCategory(word, categories);
            }
        });
    }

    function addCategory(word, categoriesSet) {
        const wordLower = word.toLowerCase();

        for (const [category, words] of Object.entries(BANNED_CATEGORIES)) {
            if (Array.isArray(words) && words.some(w => w.toLowerCase() === wordLower)) {
                categoriesSet.add(category);
                return;
            }
        }

        if (Array.isArray(BANNED_INSULTS) && BANNED_INSULTS.some(w => w.toLowerCase() === wordLower)) {
            categoriesSet.add('INSULTS');
            return;
        }

        if (Array.isArray(BANNED_SYMBOLS) && BANNED_SYMBOLS.some(w => w.toLowerCase() === wordLower)) {
            categoriesSet.add('SYMBOLS');
            return;
        }
        
        if (Array.isArray(BANNED_GROUPS) && BANNED_GROUPS.some(w => w.toLowerCase() === wordLower)) {
            categoriesSet.add('GROUPS');
            return;
        }
        
        categoriesSet.add('OTHER');
    }

    checkText(user.username, 'имени пользователя');
    
    // checkText(user.discriminator, 'теге');
    
    checkText(user.globalName, 'глобальном имени');
    
    checkText(member.nickname, 'нике на сервере');

    // checkText(user.tag, 'полном имени');

    const bio = getProfileBio(member);
    checkText(bio, 'описании профиля (био)');

    if (member.presence) {
        member.presence.activities.forEach(activity => {
            checkText(activity.state, 'статусе');
            checkText(activity.details, 'описании активности');
            checkText(activity.name, 'названии активности');
        });
    }
    
    return {
        warnings: warnings,
        foundItems: [...new Set(foundItems)],
        categories: [...categories],
        dangerLevel: warnings.length > 5 ? 'Высокий' : warnings.length > 2 ? 'Средний' : 'Низкий',
        isSuspicious: warnings.length > 0,
        totalChecks: ALL_BANNED_ITEMS.length,
        profileInfo: {
            username: user.username,
            discriminator: user.discriminator,
            globalName: user.globalName,
            nickname: member.nickname,
            bio: bio
        }
    };
}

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

client.once('ready', () => {
    console.log(`Бот ${client.user.tag} успешно запущен!`);
    console.log(`На ${client.guilds.cache.size} серверах`);
    console.log(`Загружено запреток: ${ALL_BANNED_ITEMS.length} слов/символов`);

    client.user.setPresence({
        activities: [{ name: '👀', type: ActivityType.Watching }],
        status: 'online'
    });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const content = message.content.trim();
    
    const utils = {
        createWideEmbed,
        formatDate,
        getStatusText,
        getActivePlatform,
        getDetailedPlatforms,
        scanUserProfile,
        getProfileBio 
    };
    
    if (content === '/help') {
        return executeHelp(message, utils);
    }

    if (content.startsWith('/scan')) {
        return executeScan(message, content, utils);
    }

    if (content.startsWith('/userinfo')) {
        return executeUserInfo(message, content, utils);
    }

    if (content.startsWith('/activeplatform')) {
        return executeActivePlatform(message, content, utils);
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
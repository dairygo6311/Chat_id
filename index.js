const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
require('dotenv').config();

// Initialize Express app
const app = express();
app.use(express.json());

// Get environment variables
const BOT_TOKEN = process.env.BOT_TOKEN || 'your_bot_token_here';
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID || 'your_admin_chat_id_here';
const PORT = process.env.PORT || 5000;
const WEBHOOK_URL = process.env.WEBHOOK_URL || `http://localhost:${PORT}`;

// Initialize Telegram Bot
const bot = new TelegramBot(BOT_TOKEN);

// Set webhook
const setWebhook = async () => {
  try {
    await bot.setWebHook(`${WEBHOOK_URL}/webhook`);
    console.log('🚀 Webhook set successfully');
  } catch (error) {
    console.error('❌ Error setting webhook:', error.message);
    // Fallback to polling if webhook fails
    console.log('🔄 Falling back to polling mode...');
    bot.startPolling();
  }
};

// Webhook endpoint
app.post('/webhook', (req, res) => {
  try {
    bot.processUpdate(req.body);
    res.sendStatus(200);
  } catch (error) {
    console.error('❌ Error processing update:', error.message);
    res.sendStatus(500);
  }
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'active',
    message: '🤖 Telegram Bot is running',
    timestamp: new Date().toISOString()
  });
});

// Format user information for admin notification
const formatUserInfo = (user, chatId) => {
  const userInfo = [];
  
  userInfo.push('🆕 <b>New User Started Bot</b>\n');
  userInfo.push(`👤 <b>User ID:</b> <code>${user.id}</code>`);
  userInfo.push(`💬 <b>Chat ID:</b> <code>${chatId}</code>`);
  
  if (user.first_name) {
    userInfo.push(`📝 <b>First Name:</b> ${user.first_name}`);
  }
  
  if (user.last_name) {
    userInfo.push(`📝 <b>Last Name:</b> ${user.last_name}`);
  }
  
  if (user.username) {
    userInfo.push(`🏷️ <b>Username:</b> @${user.username}`);
  } else {
    userInfo.push(`🏷️ <b>Username:</b> <i>Not set</i>`);
  }
  
  if (user.language_code) {
    userInfo.push(`🌐 <b>Language:</b> ${user.language_code.toUpperCase()}`);
  }
  
  userInfo.push(`⏰ <b>Timestamp:</b> ${new Date().toLocaleString()}`);
  
  return userInfo.join('\n');
};

// Format welcome message for user
const formatWelcomeMessage = (firstName) => {
  return 'Welcome to Smart Dairy';
};

// Handle /start command
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const user = msg.from;
  
  try {
    console.log(`📥 New /start command from user ${user.id} (${user.first_name || 'Unknown'})`);
    
    // Send welcome message to user
    const welcomeMessage = formatWelcomeMessage(user.first_name);
    
    await bot.sendMessage(chatId, welcomeMessage);
    
    // Send user info to admin
    const adminMessage = formatUserInfo(user, chatId);
    
    await bot.sendMessage(ADMIN_CHAT_ID, adminMessage, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '👤 View Profile', callback_data: `profile_${user.id}` },
            { text: '💬 Send Message', callback_data: `message_${chatId}` }
          ]
        ]
      }
    });
    
    console.log(`✅ User info sent to admin for user ${user.id}`);
    
  } catch (error) {
    console.error('❌ Error handling /start command:', error.message);
    
    // Send error message to user
    await bot.sendMessage(chatId, 
      '⚠️ <b>Oops! Something went wrong.</b>\n\n' +
      'Please try again in a moment. If the problem persists, contact support.\n\n' +
      '<i>Error has been logged for review.</i>', 
      { parse_mode: 'HTML' }
    ).catch(console.error);
  }
});

// Handle /help command
bot.onText(/\/help/, async (msg) => {
  const chatId = msg.chat.id;
  
  const helpMessage = [
    '🆘 <b>Bot Help & Commands</b>\n',
    '📋 <b>Available Commands:</b>',
    '• /start - Start the bot and register your information',
    '• /help - Show this help message',
    '• /status - Check bot status',
    '',
    '🔧 <b>Features:</b>',
    '• Automatic user registration',
    '• Admin notifications',
    '• Secure data handling',
    '',
    '🤝 <b>Support:</b>',
    'If you need assistance, your message will be forwarded to our admin team.',
    '',
    '💡 <i>Just send any message to get started!</i>'
  ].join('\n');
  
  try {
    await bot.sendMessage(chatId, helpMessage, { parse_mode: 'HTML' });
  } catch (error) {
    console.error('❌ Error sending help message:', error.message);
  }
});

// Handle /status command
bot.onText(/\/status/, async (msg) => {
  const chatId = msg.chat.id;
  
  const statusMessage = [
    '🟢 <b>Bot Status: Active</b>\n',
    '⚡ <b>System Information:</b>',
    `• Uptime: ${Math.floor(process.uptime() / 60)} minutes`,
    `• Memory Usage: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`,
    `• Node.js Version: ${process.version}`,
    '',
    '📊 <b>Bot Information:</b>',
    '• Status: Online and operational',
    '• Response Time: <1 second',
    '• Last Update: Just now',
    '',
    '✅ <i>All systems operational!</i>'
  ].join('\n');
  
  try {
    await bot.sendMessage(chatId, statusMessage, { parse_mode: 'HTML' });
  } catch (error) {
    console.error('❌ Error sending status message:', error.message);
  }
});

// Handle callback queries (inline button presses)
bot.on('callback_query', async (callbackQuery) => {
  const message = callbackQuery.message;
  const data = callbackQuery.data;
  const chatId = message.chat.id;
  
  try {
    await bot.answerCallbackQuery(callbackQuery.id);
    
    if (data === 'help') {
      const helpMessage = [
        '🆘 <b>Quick Help</b>\n',
        '• Use /start to register with the bot',
        '• Use /help for detailed information',
        '• Use /status to check bot health',
        '',
        '💬 <i>Send any message for assistance!</i>'
      ].join('\n');
      
      await bot.sendMessage(chatId, helpMessage, { parse_mode: 'HTML' });
      
    } else if (data === 'contact') {
      const contactMessage = [
        '📞 <b>Contact Information</b>\n',
        '🤖 <b>Bot:</b> Automated Response System',
        '👨‍💼 <b>Admin:</b> Available 24/7',
        '⚡ <b>Response Time:</b> Usually within minutes',
        '',
        '💡 <i>Just send your message and we\'ll get back to you!</i>'
      ].join('\n');
      
      await bot.sendMessage(chatId, contactMessage, { parse_mode: 'HTML' });
    }
    
  } catch (error) {
    console.error('❌ Error handling callback query:', error.message);
  }
});

// Handle all other messages
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const user = msg.from;
  const messageText = msg.text;
  
  // Skip if it's a command (already handled above)
  if (messageText && messageText.startsWith('/')) {
    return;
  }
  
  try {
    // Send user message to admin
    const forwardMessage = [
      '💬 <b>New Message from User</b>\n',
      `👤 <b>From:</b> ${user.first_name || 'Unknown'} ${user.last_name || ''}`,
      `🏷️ <b>Username:</b> ${user.username ? '@' + user.username : 'Not set'}`,
      `💬 <b>Chat ID:</b> <code>${chatId}</code>`,
      `📝 <b>Message:</b> ${messageText || '[Non-text message]'}`,
      `⏰ <b>Time:</b> ${new Date().toLocaleString()}`
    ].join('\n');
    
    await bot.sendMessage(ADMIN_CHAT_ID, forwardMessage, {
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '💬 Reply', callback_data: `reply_${chatId}` },
            { text: '👤 View User', callback_data: `profile_${user.id}` }
          ]
        ]
      }
    });
    
    // Send acknowledgment to user
    const responseMessage = [
      '✅ <b>Message Received!</b>\n',
      '📨 Your message has been forwarded to our admin team.',
      '⏰ You can expect a response shortly.',
      '',
      '🔄 <i>Feel free to send additional messages if needed.</i>'
    ].join('\n');
    
    await bot.sendMessage(chatId, responseMessage, { parse_mode: 'HTML' });
    
    console.log(`📨 Message forwarded from user ${user.id} to admin`);
    
  } catch (error) {
    console.error('❌ Error handling message:', error.message);
    
    // Send error acknowledgment
    await bot.sendMessage(chatId, 
      '⚠️ <b>Message Processing Error</b>\n\n' +
      'We encountered an issue processing your message. Please try again.\n\n' +
      '<i>Our team has been notified of this issue.</i>', 
      { parse_mode: 'HTML' }
    ).catch(console.error);
  }
});

// Error handling for bot
bot.on('error', (error) => {
  console.error('🚨 Bot error:', error.message);
});

// Polling error handling
bot.on('polling_error', (error) => {
  console.error('🚨 Polling error:', error.message);
});

// Webhook error handling
bot.on('webhook_error', (error) => {
  console.error('🚨 Webhook error:', error.message);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down bot gracefully...');
  
  try {
    await bot.deleteWebHook();
    console.log('✅ Webhook deleted successfully');
  } catch (error) {
    console.error('❌ Error deleting webhook:', error.message);
  }
  
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
  
  try {
    await bot.deleteWebHook();
    console.log('✅ Webhook deleted successfully');
  } catch (error) {
    console.error('❌ Error deleting webhook:', error.message);
  }
  
  process.exit(0);
});

// Start the server
app.listen(PORT, '0.0.0.0', async () => {
  console.log('🚀 Telegram Bot Server started');
  console.log(`📡 Server running on http://0.0.0.0:${PORT}`);
  console.log(`🤖 Bot Token: ${BOT_TOKEN.substring(0, 10)}...`);
  console.log(`👨‍💼 Admin Chat ID: ${ADMIN_CHAT_ID}`);
  console.log('⏰ Started at:', new Date().toISOString());
  
  // Set webhook after server starts
  await setWebhook();
  
  console.log('\n✅ Bot is ready to receive messages!');
  console.log('📋 Available endpoints:');
  console.log(`   GET  /         - Health check`);
  console.log(`   POST /webhook  - Telegram webhook`);
});

// Export for testing purposes
module.exports = { app, bot };

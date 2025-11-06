import os
import logging
from pathlib import Path
from typing import Set
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes
from .database import MediaDB, init_db

logger = logging.getLogger(__name__)

UPLOAD_DIR = Path(__file__).parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Store allowed users
ALLOWED_USERS: Set[int] = set()


def load_allowed_users():
    """Load allowed users from environment variable."""
    allowed_str = os.getenv("ALLOWED_USERS", "")
    if allowed_str:
        for user_id in allowed_str.split(","):
            try:
                ALLOWED_USERS.add(int(user_id.strip()))
            except ValueError:
                logger.warning(f"Invalid user ID in ALLOWED_USERS: {user_id}")


def is_user_allowed(user_id: int) -> bool:
    """Check if a user is allowed to use the bot."""
    return user_id in ALLOWED_USERS


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle the /start command."""
    user_id = update.effective_user.id

    if not is_user_allowed(user_id):
        await update.message.reply_text(
            "Sorry, you don't have access to this bot. Contact the administrator."
        )
        return

    await update.message.reply_text(
        "Welcome to the Media Gallery Bot!\n\n"
        "Send me photos or videos, and I'll add them to the shared gallery.\n"
        "Use the mini app to categorize and organize your media."
    )


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle the /help command."""
    if not is_user_allowed(update.effective_user.id):
        return

    await update.message.reply_text(
        "Available commands:\n"
        "/start - Start the bot\n"
        "/help - Show this help message\n\n"
        "Just send me photos or videos to add them to the gallery!"
    )


async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle photo messages."""
    user_id = update.effective_user.id

    if not is_user_allowed(user_id):
        await update.message.reply_text("You don't have access to this bot.")
        return

    try:
        # Get the largest photo
        photo = update.message.photo[-1]
        file = await context.bot.get_file(photo.file_id)

        # Generate filename
        filename = f"{photo.file_unique_id}.jpg"
        file_path = UPLOAD_DIR / filename

        # Download the file
        await file.download_to_drive(file_path)

        # Save to database
        await MediaDB.add_media(
            file_id=photo.file_id,
            file_unique_id=photo.file_unique_id,
            file_type="photo",
            file_path=str(file_path),
            uploaded_by=user_id,
            width=photo.width,
            height=photo.height,
            file_size=photo.file_size
        )

        await update.message.reply_text(
            "Photo added to the gallery! Use the mini app to categorize it."
        )

    except Exception as e:
        logger.error(f"Error handling photo: {e}")
        await update.message.reply_text("Failed to save photo. Please try again.")


async def handle_video(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle video messages."""
    user_id = update.effective_user.id

    if not is_user_allowed(user_id):
        await update.message.reply_text("You don't have access to this bot.")
        return

    try:
        video = update.message.video
        file = await context.bot.get_file(video.file_id)

        # Generate filename
        filename = f"{video.file_unique_id}.mp4"
        file_path = UPLOAD_DIR / filename

        # Download the file
        await file.download_to_drive(file_path)

        # Handle thumbnail if available
        thumbnail_path = None
        if video.thumb:
            thumb_filename = f"{video.file_unique_id}_thumb.jpg"
            thumb_path = UPLOAD_DIR / thumb_filename
            thumb_file = await context.bot.get_file(video.thumb.file_id)
            await thumb_file.download_to_drive(thumb_path)
            thumbnail_path = str(thumb_path)

        # Save to database
        await MediaDB.add_media(
            file_id=video.file_id,
            file_unique_id=video.file_unique_id,
            file_type="video",
            file_path=str(file_path),
            uploaded_by=user_id,
            thumbnail_path=thumbnail_path,
            width=video.width,
            height=video.height,
            duration=video.duration,
            file_size=video.file_size
        )

        await update.message.reply_text(
            "Video added to the gallery! Use the mini app to categorize it."
        )

    except Exception as e:
        logger.error(f"Error handling video: {e}")
        await update.message.reply_text("Failed to save video. Please try again.")


async def error_handler(update: object, context: ContextTypes.DEFAULT_TYPE):
    """Handle errors."""
    logger.error(f"Update {update} caused error {context.error}")


async def setup_bot() -> Application:
    """Set up and return the bot application."""
    # Load environment variables
    load_allowed_users()

    # Initialize database
    await init_db()

    # Create application
    token = os.getenv("TELEGRAM_TOKEN")
    if not token:
        raise ValueError("TELEGRAM_TOKEN environment variable is not set")

    # Check if custom bot API URL is set
    bot_api_url = os.getenv("BOT_API_URL")
    if bot_api_url:
        application = Application.builder().token(token).base_url(f"{bot_api_url}/bot").build()
    else:
        application = Application.builder().token(token).build()

    # Add handlers
    application.add_handler(CommandHandler("start", start_command))
    application.add_handler(CommandHandler("help", help_command))
    application.add_handler(MessageHandler(filters.PHOTO, handle_photo))
    application.add_handler(MessageHandler(filters.VIDEO, handle_video))
    application.add_error_handler(error_handler)

    return application


async def start_bot():
    """Start the bot."""
    application = await setup_bot()
    await application.initialize()
    await application.start()
    await application.updater.start_polling()
    logger.info("Bot started successfully!")
    return application


async def stop_bot(application: Application):
    """Stop the bot."""
    await application.updater.stop()
    await application.stop()
    await application.shutdown()
    logger.info("Bot stopped successfully!")

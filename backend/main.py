import asyncio
import logging
import os
from dotenv import load_dotenv
import uvicorn
from app.api import app as fastapi_app
from app.bot import start_bot, stop_bot
from app.database import init_db

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO
)
logger = logging.getLogger(__name__)


async def main():
    """Main function to run both the bot and API server."""
    # Initialize database
    await init_db()
    logger.info("Database initialized")

    # Start the Telegram bot
    bot_application = await start_bot()
    logger.info("Telegram bot started")

    # Run FastAPI server
    config = uvicorn.Config(
        fastapi_app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
    server = uvicorn.Server(config)

    try:
        await server.serve()
    except KeyboardInterrupt:
        logger.info("Shutting down...")
    finally:
        await stop_bot(bot_application)


if __name__ == "__main__":
    asyncio.run(main())

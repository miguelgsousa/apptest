const axios = require('axios');
const logger = require('../utils/logger');

const mockData = (username) => ({
  username,
  profile_image_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(username)}`,
  followers: Math.floor(Math.random() * 100000),
  posted_today: Math.random() > 0.5,
  last_video_views: Math.floor(Math.random() * 50000),
});

const fetchTikTokAccountData = async (username) => {
  if (!process.env.TIKTOK_API_KEY || process.env.NODE_ENV === 'development') {
    logger.warn('Using mock TikTok data');
    return mockData(username);
  }

  try {
    const response = await axios.get(`${process.env.TIKTOK_API_URL}/accounts/${encodeURIComponent(username)}`, {
      headers: {
        Authorization: `Bearer ${process.env.TIKTOK_API_KEY}`,
      },
      timeout: 10000,
    });

    return response.data;
  } catch (error) {
    logger.error('Failed to fetch TikTok API data', { error: error.message });
    throw new Error('Unable to fetch TikTok account data');
  }
};

module.exports = {
  fetchTikTokAccountData,
};

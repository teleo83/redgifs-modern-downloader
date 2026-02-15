const { getToken, apiClient } = require("./auth");

const BASE_URL = "https://api.redgifs.com/v2";

async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function getUserGifs(username, page = 1, retries = 3) {
    const token = await getToken();

    try {
        const response = await apiClient.get(
            `${BASE_URL}/users/${username}/search`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                params: {
                    order: "new",
                    count: 100,
                    page
                }
            }
        );

        return response.data.gifs || [];

    } catch (error) {

        if (retries > 0 && (error.response?.status === 429 || error.response?.status === 500)) {
            console.log("⏳ Retry em 3 segundos...");
            await delay(3000);
            return getUserGifs(username, page, retries - 1);
        }

        throw error;
    }
}

module.exports = { getUserGifs };

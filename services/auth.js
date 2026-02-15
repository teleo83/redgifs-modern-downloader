const axios = require("axios");

const BASE_URL = "https://api.redgifs.com/v2";

const headersBase = {
    "User-Agent": "Mozilla/5.0",
    "Origin": "https://www.redgifs.com",
    "Referer": "https://www.redgifs.com/"
};

// Criar instância axios fixa
const apiClient = axios.create({
    headers: headersBase
});

let token = null;

async function getToken() {
    if (token) return token;

    const response = await apiClient.get(`${BASE_URL}/auth/temporary`);
    token = response.data.token;

    console.log("✅ Token gerado com sucesso");

    return token;
}

module.exports = { getToken, apiClient };

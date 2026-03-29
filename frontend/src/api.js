import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:8000";

export const analyzeText = async (text) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/analyze`, { text });
    return response.data;
  } catch (error) {
    console.error("Backend unreachable. Is FastAPI running on port 8000?", error);
    return null;
  }
};
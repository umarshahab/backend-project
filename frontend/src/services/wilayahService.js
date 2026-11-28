
import api from "./api";

export const getWilayah = async () => {
  const response = await api.get("/api/wilayah/");
  return response.data;
};

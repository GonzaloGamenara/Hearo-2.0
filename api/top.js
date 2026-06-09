export default async function handler(req, res) {
  try {
    const response = await fetch(
      "https://itunes.apple.com/ar/rss/topsongs/limit=50/json",
    );
    const data = await response.json();
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: "Error en proxy top" });
  }
}

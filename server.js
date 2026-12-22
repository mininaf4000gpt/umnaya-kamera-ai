import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "15mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/analyze", async (req, res) => {
  try {
    const { image, mode, text } = req.body || {};
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "На сервере не настроен OPENAI_API_KEY." });
    }
    if (!image && !text) return res.status(400).json({ error: "Добавь фотографию или текст." });

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const instruction = mode === "summary"
      ? "Прочитай изображение или текст. Сделай краткое, понятное содержание на русском языке: главная мысль, важные факты и вывод. Не выдумывай нечитаемые фрагменты."
      : "Реши задачу с изображения или из текста. Сначала перепиши условие, затем дай пошаговое решение простым русским языком и выдели ответ. Если данных не хватает или фото нечёткое, скажи об этом.";
    const content = [{ type: "input_text", text: instruction }];
    if (text?.trim()) content.push({ type: "input_text", text: "Дополнительный текст пользователя:\n" + text });
    if (image) content.push({ type: "input_image", image_url: image });

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [{ role: "user", content }]
    });
    res.json({ answer: response.output_text || "Не удалось получить ответ. Попробуй ещё раз." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Не получилось обработать запрос. Проверь настройки API и попробуй ещё раз." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`AI camera is running on port ${port}`));
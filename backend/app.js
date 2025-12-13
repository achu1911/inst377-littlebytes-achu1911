import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";

const app = express();

app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

app.get("/api/recipes", async (req, res) => {
  try {
    const ingredientList = req.query.ingredients;
    if (!ingredientList) {
      return res.status(400).json({ error: "Ingredients required" });
    }

    const ingredients = ingredientList.split(",").map(i => i.trim());
    let results = [];

    for (const ingredient of ingredients) {
      const r = await fetch(
        `https://www.themealdb.com/api/json/v1/1/filter.php?i=${ingredient}`
      );
      const d = await r.json();
      results.push(d.meals || []);
    }

    if (!results[0]?.length) {
      return res.json({ meals: [] });
    }

    const intersection = results.reduce((acc, list) => {
      const ids = list.map(m => m.idMeal);
      return acc.filter(m => ids.includes(m.idMeal));
    }, results[0]);

    res.json({ meals: intersection });
  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/recipe/:id", async (req, res) => {
  const r = await fetch(
    `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${req.params.id}`
  );
  const d = await r.json();
  res.json({ meal: d.meals ? d.meals[0] : null });
});

app.get("/api/favorites", async (req, res) => {
  const { data, error } = await supabase.from("favorites").select("*");
  if (error) return res.status(500).json({ error });
  res.json({ favorites: data });
});

app.post("/api/favorites", async (req, res) => {
  const { recipe_id, recipe_name, image } = req.body;
  const { error } = await supabase.from("favorites").insert([
    { recipe_id, recipe_name, image }
  ]);
  if (error) return res.status(500).json({ error });
  res.json({ success: true });
});

app.delete("/api/favorites/:id", async (req, res) => {
  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("id", req.params.id);
  if (error) return res.status(500).json({ error });
  res.json({ success: true });
});

export default app;

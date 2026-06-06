const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 10000;

app.get("/", (req, res) => {
  res.send("Dhun MCP Server is LIVE");
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", server: "Dhun MCP", time: new Date().toISOString() });
});

app.post("/mcp", async (req, res) => {
  const { tool, input } = req.body;
  try {
    if (tool === "get_stock_price") {
      const { symbol } = input;
      const url = "https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?interval=1d&range=1d";
      const response = await fetch(url);
      const data = await response.json();
      const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
      const currency = data?.chart?.result?.[0]?.meta?.currency;
      return res.json({ result: price ? symbol + ": " + price + " " + currency : "No data for " + symbol });
    }
    if (tool === "market_analysis") {
      const { symbol, period = "1m" } = input;
      const url = "https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?interval=1d&range=" + period;
      const response = await fetch(url);
      const data = await response.json();
      const result = data?.chart?.result?.[0];
      if (!result) return res.json({ result: "No data for " + symbol });
      const prices = result.indicators?.quote?.[0]?.close?.filter(Boolean) || [];
      const high = Math.max(...prices).toFixed(2);
      const low = Math.min(...prices).toFixed(2);
      const latest = prices[prices.length - 1].toFixed(2);
      const oldest = prices[0].toFixed(2);
      const change = (((latest - oldest) / oldest) * 100).toFixed(2);
      const trend = change > 0 ? "Bullish" : "Bearish";
      return res.json({ result: symbol + " (" + period + "): Price=" + latest + ", High=" + high + ", Low=" + low + ", Change=" + change + "%, Trend=" + trend });
    }
    if (tool === "portfolio_summary") {
      const { stocks } = input;
      const results = [];
      for (const symbol of stocks) {
        const url = "https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?interval=1d&range=1d";
        const response = await fetch(url);
        const data = await response.json();
        const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
        results.push(symbol + ": " + (price || "N/A"));
      }
      return res.json({ result: "Portfolio: " + results.join(", ") });
    }
    res.json({ error: "Unknown tool: " + tool });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, function() {
  console.log("Dhun MCP Server running on port " + PORT);
});

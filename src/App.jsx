import { useState, useEffect } from "react";

export default function App() {
  
  const [crop, setCrop] = useState("TOMATO");
  const [parsedData, setParsedData] = useState(null);
  const [selectedSoil, setSelectedSoil] = useState(null);
  const [score, setScore] = useState(null);
  const [recommendation, setRecommendation] = useState("");
  const [aiAdvice, setAiAdvice] = useState("");

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      const text = event.target.result.trim();

      const lines = text.split(/\r?\n/);
      const headers = lines[0]
  .split(",")
  .map(h => h.trim().toLowerCase())
  .map(h => {
    if (h === "n") return "nitrogen";
    if (h === "p") return "phosphorus";
    if (h === "k") return "potassium";
    if (h === "ph") return "ph_level";
    if (h === "soilid" || h === "soil_id") return "soil_id";
    return h;
  });
      const rows = lines.slice(1);

      const dataArray = rows.map(row => {
        const values = row.split(",").map(v => v.trim());
        const obj = {};

        headers.forEach((h, i) => {
          obj[h] = values[i];
        });

        return obj;
      });

      setParsedData(dataArray);
      if (dataArray.length > 0) {
  setSelectedSoil(dataArray[0]);
} else{
  alert("No valid data found in the CSV.");
}
    };

    reader.readAsText(file);
  };

  useEffect(() => {

    if (selectedSoil) {

      const result = calculateScore(selectedSoil, crop);
      const bestCrop = getBestCrop(selectedSoil)[0]?.crop;

      setScore(result.score);
      setRecommendation(result.recommendation);

      fetch("http://localhost:3000/ai-advice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          crop: crop,
          bestCrop: bestCrop,
          score: result.score,
          recommendation: result.recommendation
        })
      })
      .then(res => res.json())
      .then(data => {
        setAiAdvice(data.advice);
      })
      .catch(err => {
        console.error("AI error:", err);
      });

    }

  }, [crop, selectedSoil]);

  function calculateScore(data, crop) {

  let score = 100;
  let deficiencies = [];

  const nitrogen = Number(data.nitrogen);
  const phosphorus = Number(data.phosphorus);
  const potassium = Number(data.potassium);
  const ph = Number(data.ph_level);

  // UNIVERSAL DEFICIENCIES
  if (nitrogen < 20) {
    score -= 15;
    deficiencies.push("Nitrogen");
  }

  if (phosphorus < 15) {
    score -= 15;
    deficiencies.push("Phosphorus");
  }

  if (potassium < 150) {
    score -= 15;
    deficiencies.push("Potassium");
  }

  // CROP CRITICAL NUTRIENTS
  const cropCritical = {
    TOMATO: { nutrient: "potassium", threshold: 200 },
    WHEAT: { nutrient: "nitrogen", threshold: 30 },
    RICE: { nutrient: "phosphorus", threshold: 25 },
    MAIZE: { nutrient: "nitrogen", threshold: 35 }
  };

  const critical = cropCritical[crop];

  if (Number(data[critical.nutrient]) < critical.threshold) {
    score -= 10;
  }

  // pH RANGE
  const ranges = {
    TOMATO: [6.0, 7.0],
    WHEAT: [6.0, 7.5],
    RICE: [5.0, 6.5],
    MAIZE: [5.8, 7.0]
  };

  const [min, max] = ranges[crop];

  if (ph < min || ph > max) {
    score -= 20;
  }

  // FERTILIZER RECOMMENDATION
  let recommendation = "No fertilizer needed";

  if (nitrogen < 20) {
    recommendation = "Apply Urea fertilizer (Nitrogen)";
  }
  else if (phosphorus < 15) {
    recommendation = "Apply DAP fertilizer (Phosphorus)";
  }
  else if (potassium < 150) {
    recommendation = "Apply MOP fertilizer (Potassium)";
  }
  score=Math.max(score, 0);

  return {
    score,
    deficiencies,
    recommendation
  };
}

  function getBestCrop(soil) {

    const crops = ["TOMATO", "WHEAT", "RICE", "MAIZE"];
    let results = [];

    crops.forEach((c) => {
      const result = calculateScore(soil, c);

      results.push({
        crop: c,
        score: result.score
      });
    });

    results.sort((a, b) => b.score - a.score);

    return results;
  }

  const bestCrops = selectedSoil ? getBestCrop(selectedSoil) : [];

 return (
<div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center px-4">

<div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 max-w-5xl w-full green-100 shadow-[0_10px_40px_rgba(22,163,74,0.35)]">

<div className="mb-6 text-center">

<h1
className="text-[45px] font-bold tracking-tight bg-gradient-to-r from-green-600 to-emerald-400 bg-clip-text text-transparent"
style={{ fontFamily: "Poppins, sans-serif" }}
>
🍂CropAI
</h1>

<p className="text-green-600 text-sm mt-2"
style={{ fontFamily: "Poppins, sans-serif" }}>
AI-Powered Soil Health & Crop Suitability Analysis
</p>

</div>


<div className="mb-4">
<label className="font-semibold">Select Crop:</label>

<select
value={crop}
onChange={(e) => setCrop(e.target.value)}
className="w-full mt-2 border border-green-300 bg-green-50 text-green-800 rounded-lg p-2 font-semibold transition duration-300 focus:outline-none focus:ring-2 focus:ring-green-400"
>
<option value="TOMATO">🍅Tomato</option>
<option value="WHEAT">🌾Wheat</option>
<option value="RICE">🍚Rice</option>
<option value="MAIZE">🌽Maize</option>
</select>
</div>


<div className="mb-6">
<input
type="file"
accept=".csv"
onChange={handleFileUpload}
className="w-full mt-2 border border-green-300 bg-green-50 rounded-lg p-2 text-green-800 focus:outline-none focus:ring-2 focus:ring-green-400"
/>
</div>


{parsedData && (
<div className="mb-4">

<label className="font-semibold">Select Soil Sample:</label>

<select
className="w-full mt-2 border border-green-300 bg-green-50 text-green-800 rounded-lg p-2 font-semibold focus:outline-none focus:ring-2 focus:ring-green-400"
onChange={(e) => {
const soil = parsedData.find(
s => String(s.soil_id) === e.target.value
);
setSelectedSoil(soil);
}}
>

{parsedData.map((soil) => (
<option key={soil.soil_id} value={soil.soil_id}>
{soil.soil_id}
</option>
))}

</select>

</div>
)}


{selectedSoil && (

<div>

<div className="bg-green-50 border border-green-200 rounded-xl p-4 grid grid-cols-2 gap-4">

<div className="bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-sm hover:shadow-md transition">
<h4 className="font-semibold text-sm text-blue-700">Nitrogen</h4>
<p className="text-xl font-bold">{selectedSoil?.nitrogen}</p>
</div>

<div className="bg-purple-50 border border-purple-200 rounded-lg p-3 shadow-sm hover:shadow-md transition">
<h4 className="font-semibold text-sm text-purple-700">Phosphorus</h4>
<p className="text-xl font-bold">{selectedSoil?.phosphorus}</p>
</div>

<div className="bg-orange-50 border border-orange-200 rounded-lg p-3 shadow-sm hover:shadow-md transition">
<h4 className="font-semibold text-sm text-orange-700">Potassium</h4>
<p className="text-xl font-bold">{selectedSoil?.potassium}</p>
</div>

<div className="bg-pink-50 border border-pink-200 rounded-lg p-3 shadow-sm hover:shadow-md transition">
<h4 className="font-semibold text-sm text-pink-700">pH Level</h4>
<p className="text-xl font-bold">{selectedSoil?.ph_level}</p>
</div>

</div>


<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">

<div>

<div className="bg-green-50 border border-green-200 rounded-lg p-4 shadow-sm space-y-2">

<h4 className="font-semibold text-lg text-green-700">
Suitability Score
</h4>

<p
className={`text-2xl font-bold ${
  score < 60
    ? "text-red-600"
    : score < 80
    ? "text-yellow-600"
    : "text-green-600"
}`}
>
{score}
</p>
<p
className={`text-sm font-semibold ${
  score < 60
    ? "text-red-600"
    : score < 80
    ? "text-yellow-600"
    : "text-green-600"
}`}
>
{score >= 80 && "Highly Suitable"}
{score >= 60 && score < 80 && "Moderately Suitable"}
{score < 60 && "Poor Suitability"}
</p>
<div className="w-full bg-gray-200 rounded-full h-3 mt-2">
<div
className={`h-3 rounded-full transition-all duration-500 ${
  score < 60
    ? "bg-red-500"
    : score < 80
    ? "bg-yellow-400"
    : "bg-green-500"
}`}
style={{ width: `${score}%` }}
></div>
</div>

</div>

<div className="text-gray-800 text-lg mt-2">
<span className="font-semibold">
🧪 Fertilizer Recommendation:
</span>

<span className="font-bold text-green-700 ml-2 text-xl">
{recommendation}
</span>

</div>

</div>

</div>


{bestCrops.length > 0 && (

<div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3">

<h4 className="font-semibold text-green-700 mb-1">
🌱 Best Crops For This Soil
</h4>

{bestCrops.slice(0,3).map((c,i) => (
<p key={c.crop} className="text-sm font-semibold">

{i === 0 && "🥇 "}
{i === 1 && "🥈 "}
{i === 2 && "🥉 "}

{c.crop} — {c.score}

</p>
))}

</div>

)}


<div className="mt-5 bg-white border border-green-200 rounded-xl p-4 shadow-md">

<div className="flex items-center gap-2 mb-2">
<span className="text-xl">🤖</span>
<h3 className="font-bold text-green-700">
AI Agronomist Insight
</h3>
</div>

<p className="text-gray-700 text-sm leading-relaxed font-semibold">
{aiAdvice ? aiAdvice : "🤖 Generating AI insight..."}
</p>

</div>

</div>

)}

</div>

</div>
);
}
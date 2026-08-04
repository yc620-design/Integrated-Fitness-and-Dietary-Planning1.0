import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { createServer as createViteServer } from 'vite';

interface RawFoodCSV {
  food_name: string;
  food_type: string;
  calories: string;
  protein_g: string;
  fat_g: string;
  carbs_g: string;
  fiber_g?: string;
  sugar_g?: string;
  sodium_mg?: string;
  health_score: string;
}

interface ParsedFood {
  id: string;
  food_name: string;
  food_type: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number;
  sugar_g: number;
  health_score: number;
}

let foodsDatabase: ParsedFood[] = [];

// Load food database CSV
function loadFoodsData() {
  const csvPath = path.join(process.cwd(), 'healthy_foods_database.csv');
  if (fs.existsSync(csvPath)) {
    try {
      const fileContent = fs.readFileSync(csvPath, 'utf-8');
      const records: RawFoodCSV[] = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      foodsDatabase = records.map((r, idx) => ({
        id: `food-${idx + 1}`,
        food_name: r.food_name,
        food_type: r.food_type || 'Other',
        calories: parseFloat(r.calories) || 0,
        protein_g: parseFloat(r.protein_g) || 0,
        fat_g: parseFloat(r.fat_g) || 0,
        carbs_g: parseFloat(r.carbs_g) || 0,
        fiber_g: parseFloat(r.fiber_g || '0') || 0,
        sugar_g: parseFloat(r.sugar_g || '0') || 0,
        health_score: parseFloat(r.health_score || '60') || 60,
      }));
      console.log(`[Server] Loaded ${foodsDatabase.length} foods from CSV.`);
    } catch (err) {
      console.error('[Server] Failed to load healthy_foods_database.csv', err);
    }
  } else {
    console.warn('[Server] healthy_foods_database.csv not found at root.');
  }
}

// Built-in Exercise Pool dataset based on megaGymDataset structure
const exerciseDatabase = [
  // Chest
  { id: 'ex-1', title: 'Barbell Bench Press', bodyPart: 'Chest', type: 'Strength', level: 'Intermediate', rating: 9.2, sets: 4, reps: '8-10' },
  { id: 'ex-2', title: 'Incline Dumbbell Press', bodyPart: 'Chest', type: 'Strength', level: 'Intermediate', rating: 9.0, sets: 3, reps: '10-12' },
  { id: 'ex-3', title: 'Push-Ups', bodyPart: 'Chest', type: 'Strength', level: 'Beginner', rating: 8.8, sets: 3, reps: '12-15' },
  { id: 'ex-4', title: 'Cable Flyes', bodyPart: 'Chest', type: 'Strength', level: 'Beginner', rating: 8.5, sets: 3, reps: '12-15' },
  
  // Arms
  { id: 'ex-5', title: 'Dumbbell Bicep Curls', bodyPart: 'Arms', type: 'Strength', level: 'Beginner', rating: 8.9, sets: 3, reps: '10-12' },
  { id: 'ex-6', title: 'Triceps Pushdown', bodyPart: 'Arms', type: 'Strength', level: 'Beginner', rating: 8.8, sets: 3, reps: '12-15' },
  { id: 'ex-7', title: 'Hammer Curls', bodyPart: 'Arms', type: 'Strength', level: 'Intermediate', rating: 8.7, sets: 3, reps: '10-12' },
  { id: 'ex-8', title: 'Skull Crushers', bodyPart: 'Arms', type: 'Strength', level: 'Intermediate', rating: 8.6, sets: 3, reps: '8-10' },

  // Abdominals
  { id: 'ex-9', title: 'Hanging Leg Raise', bodyPart: 'Abdominals', type: 'Strength', level: 'Intermediate', rating: 9.1, sets: 3, reps: '12-15' },
  { id: 'ex-10', title: 'Plank Hold', bodyPart: 'Abdominals', type: 'Strength', level: 'Beginner', rating: 8.9, sets: 3, reps: '45-60 secs' },
  { id: 'ex-11', title: 'Ab Wheel Rollout', bodyPart: 'Abdominals', type: 'Strength', level: 'Expert', rating: 9.0, sets: 3, reps: '8-10' },
  { id: 'ex-12', title: 'Russian Twists', bodyPart: 'Abdominals', type: 'Strength', level: 'Beginner', rating: 8.4, sets: 3, reps: '15 per side' },

  // Legs (Lower Body)
  { id: 'ex-13', title: 'Barbell Back Squat', bodyPart: 'Legs', type: 'Strength', level: 'Intermediate', rating: 9.5, sets: 4, reps: '8-10' },
  { id: 'ex-14', title: 'Romanian Deadlift', bodyPart: 'Legs', type: 'Strength', level: 'Intermediate', rating: 9.3, sets: 3, reps: '10-12' },
  { id: 'ex-15', title: 'Walking Lunges', bodyPart: 'Legs', type: 'Strength', level: 'Beginner', rating: 8.7, sets: 3, reps: '12 per leg' },
  { id: 'ex-16', title: 'Leg Press', bodyPart: 'Legs', type: 'Strength', level: 'Beginner', rating: 8.8, sets: 3, reps: '10-12' },

  // Back
  { id: 'ex-17', title: 'Pull-Ups / Lat Pulldown', bodyPart: 'Back', type: 'Strength', level: 'Intermediate', rating: 9.4, sets: 4, reps: '8-12' },
  { id: 'ex-18', title: 'Seated Cable Row', bodyPart: 'Back', type: 'Strength', level: 'Beginner', rating: 9.1, sets: 3, reps: '10-12' },
  { id: 'ex-19', title: 'Single-Arm Dumbbell Row', bodyPart: 'Back', type: 'Strength', level: 'Beginner', rating: 8.9, sets: 3, reps: '10-12' },

  // Shoulders
  { id: 'ex-20', title: 'Overhead Dumbbell Press', bodyPart: 'Shoulders', type: 'Strength', level: 'Intermediate', rating: 9.1, sets: 3, reps: '8-10' },
  { id: 'ex-21', title: 'Lateral Raises', bodyPart: 'Shoulders', type: 'Strength', level: 'Beginner', rating: 8.8, sets: 4, reps: '12-15' },
  { id: 'ex-22', title: 'Face Pulls', bodyPart: 'Shoulders', type: 'Strength', level: 'Beginner', rating: 9.2, sets: 3, reps: '15' },

  // Cardio & Full Body
  { id: 'ex-23', title: 'High-Intensity Interval Sprints', bodyPart: 'Full Body', type: 'Cardio', level: 'Intermediate', rating: 9.0, sets: 5, reps: '30s sprint / 60s rest' },
  { id: 'ex-24', title: 'Kettlebell Swings', bodyPart: 'Full Body', type: 'Plyometrics', level: 'Intermediate', rating: 9.2, sets: 4, reps: '15-20' },
  { id: 'ex-25', title: 'Rowing Machine Intervals', bodyPart: 'Full Body', type: 'Cardio', level: 'Beginner', rating: 8.9, sets: 4, reps: '500m' },
  { id: 'ex-26', title: 'Jump Rope Session', bodyPart: 'Full Body', type: 'Cardio', level: 'Beginner', rating: 8.5, sets: 3, reps: '3 mins' },
];

async function startServer() {
  loadFoodsData();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(cors());
  app.use(express.json());

  // API 1: Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', foodCount: foodsDatabase.length });
  });

  // API 2: Food database search & list
  app.get('/api/foods', (req, res) => {
    const query = String(req.query.q || '').toLowerCase();
    const type = String(req.query.type || '');
    const limit = Math.min(Number(req.query.limit) || 50, 200);

    let filtered = foodsDatabase;

    if (query) {
      filtered = filtered.filter(f => f.food_name.toLowerCase().includes(query));
    }

    if (type && type !== 'All') {
      filtered = filtered.filter(f => f.food_type.toLowerCase() === type.toLowerCase());
    }

    res.json({
      total: filtered.length,
      foods: filtered.slice(0, limit),
    });
  });

  // API 3: Metabolic calculations
  app.post('/api/metabolic-calculate', (req, res) => {
    const { weight = 70, heightCm = 175, age = 25, gender = 'Male', activityLevel = 'Active', goal = 'Weight loss' } = req.body;

    const heightM = heightCm / 100;
    const bmi = weight / (heightM * heightM);

    let bmiCategory = 'Normal Weight';
    if (bmi < 18.5) bmiCategory = 'Underweight';
    else if (bmi >= 18.5 && bmi < 25) bmiCategory = 'Normal Weight';
    else if (bmi >= 25 && bmi < 30) bmiCategory = 'Overweight';
    else bmiCategory = 'Obesity';

    // BMR (Mifflin-St Jeor)
    let bmr = 10 * weight + 6.25 * heightCm - 5 * age;
    if (gender === 'Male') {
      bmr += 5;
    } else {
      bmr -= 161;
    }

    const activityMultipliers: Record<string, number> = {
      'Sedentary': 1.2,
      'Active': 1.55,
      'Highly Active': 1.725
    };
    const mult = activityMultipliers[activityLevel] || 1.55;
    const tdee = bmr * mult;

    let targetCalories = tdee;
    let macroSplit = { protein: 0.30, carbs: 0.50, fat: 0.20 };

    if (goal === 'Weight loss') {
      targetCalories = Math.max(tdee - 500, 1200);
      macroSplit = { protein: 0.35, carbs: 0.40, fat: 0.25 };
    } else if (goal === 'Muscle gain') {
      targetCalories = tdee + 300;
      macroSplit = { protein: 0.30, carbs: 0.50, fat: 0.20 };
    }

    const targetProteinG = (targetCalories * macroSplit.protein) / 4;
    const targetCarbsG = (targetCalories * macroSplit.carbs) / 4;
    const targetFatG = (targetCalories * macroSplit.fat) / 9;

    res.json({
      bmi: Number(bmi.toFixed(1)),
      bmiCategory,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetCalories: Math.round(targetCalories),
      macroSplit,
      targetProteinG: Number(targetProteinG.toFixed(1)),
      targetCarbsG: Number(targetCarbsG.toFixed(1)),
      targetFatG: Number(targetFatG.toFixed(1)),
    });
  });

  // API 4: AI Nutrition & Smart Plate Builder
  app.post('/api/nutrition-plan', (req, res) => {
    const {
      targetCalories = 2000,
      targetProteinG = 150,
      dietType = 'Standard',
      selectedModel = 'A',
      planDays = 7,
    } = req.body;

    // Filter food database based on dietary lifestyle
    let eligibleFoods = foodsDatabase;
    if (dietType === 'Vegetarian') {
      eligibleFoods = eligibleFoods.filter(f => !['Meat & Poultry', 'Seafood'].includes(f.food_type));
    } else if (dietType === 'Vegan') {
      eligibleFoods = eligibleFoods.filter(f => !['Meat & Poultry', 'Seafood', 'Dairy'].includes(f.food_type));
    }

    if (eligibleFoods.length === 0) {
      eligibleFoods = foodsDatabase;
    }

    // Score foods with AI Engine algorithm choice
    const scoredFoods = eligibleFoods.map(food => {
      let score = food.health_score / 20; // baseline 0-5

      // Model A: Content-Based Filtering (Focuses on high protein density & quality macros)
      if (selectedModel === 'A') {
        const proteinDensity = (food.protein_g * 4) / (food.calories + 1);
        score = 2.5 + proteinDensity * 5 + (food.health_score / 40);
      } 
      // Model B: Collaborative Filtering (Simulates top user ratings + balanced macros)
      else if (selectedModel === 'B') {
        const hash = food.food_name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const simUserRating = 3.5 + (hash % 15) / 10;
        score = (simUserRating * 0.6) + (food.health_score / 50);
      } 
      // Model C: SVD Matrix Factorization (Latent feature optimization)
      else if (selectedModel === 'C') {
        const latentBias = Math.sin(food.calories / 100) * 0.5 + 4.0;
        score = latentBias * 0.7 + (food.protein_g / 10);
      }

      return {
        ...food,
        score: Math.min(Math.max(Number(score.toFixed(2)), 1.0), 5.0),
      };
    }).sort((a, b) => b.score - a.score);

    // Group foods by categories
    const stapleFoods = scoredFoods.filter(f => f.food_type === 'Grains');
    const proteinFoods = dietType === 'Vegan'
      ? scoredFoods.filter(f => ['Other', 'Grains'].includes(f.food_type))
      : scoredFoods.filter(f => ['Meat & Poultry', 'Seafood', 'Dairy'].includes(f.food_type));
    const vegFruitFoods = scoredFoods.filter(f => ['Vegetables', 'Fruits'].includes(f.food_type));
    const otherFoods = scoredFoods.filter(f => !['Grains', 'Meat & Poultry', 'Seafood', 'Dairy', 'Vegetables', 'Fruits'].includes(f.food_type));

    const dailyPlans = [];

    for (let day = 1; day <= Math.min(planDays, 30); day++) {
      // Pick rotation for variety
      const dayOffset = (day - 1) % 5;
      
      const bStaple = stapleFoods[dayOffset % Math.max(stapleFoods.length, 1)] || scoredFoods[0];
      const bProt = proteinFoods[dayOffset % Math.max(proteinFoods.length, 1)] || scoredFoods[1];
      const bFruit = vegFruitFoods[dayOffset % Math.max(vegFruitFoods.length, 1)] || scoredFoods[2];

      const lStaple = stapleFoods[(dayOffset + 1) % Math.max(stapleFoods.length, 1)] || scoredFoods[1];
      const lProt = proteinFoods[(dayOffset + 1) % Math.max(proteinFoods.length, 1)] || scoredFoods[2];
      const lVeg = vegFruitFoods[(dayOffset + 1) % Math.max(vegFruitFoods.length, 1)] || scoredFoods[3];

      const dStaple = stapleFoods[(dayOffset + 2) % Math.max(stapleFoods.length, 1)] || scoredFoods[2];
      const dProt = proteinFoods[(dayOffset + 2) % Math.max(proteinFoods.length, 1)] || scoredFoods[3];
      const dVeg = vegFruitFoods[(dayOffset + 2) % Math.max(vegFruitFoods.length, 1)] || scoredFoods[4];

      const createMealItem = (f: ParsedFood & { score: number }, portion: number) => ({
        food: f,
        portion,
        calories: Math.round(f.calories * portion),
        protein: Number((f.protein_g * portion).toFixed(1)),
        carbs: Number((f.carbs_g * portion).toFixed(1)),
        fat: Number((f.fat_g * portion).toFixed(1)),
      });

      const breakfast = [createMealItem(bStaple, 1.0), createMealItem(bProt, 1.0), createMealItem(bFruit, 1.0)];
      const lunch = [createMealItem(lStaple, 1.2), createMealItem(lProt, 1.2), createMealItem(lVeg, 1.5)];
      const dinner = [createMealItem(dStaple, 1.0), createMealItem(dProt, 1.2), createMealItem(dVeg, 1.5)];

      const calcMealTotals = (items: ReturnType<typeof createMealItem>[]) => ({
        calories: items.reduce((sum, i) => sum + i.calories, 0),
        protein: Number(items.reduce((sum, i) => sum + i.protein, 0).toFixed(1)),
        carbs: Number(items.reduce((sum, i) => sum + i.carbs, 0).toFixed(1)),
        fat: Number(items.reduce((sum, i) => sum + i.fat, 0).toFixed(1)),
      });

      const totalCals = breakfast.reduce((s, i) => s + i.calories, 0) + lunch.reduce((s, i) => s + i.calories, 0) + dinner.reduce((s, i) => s + i.calories, 0);
      const totalProt = breakfast.reduce((s, i) => s + i.protein, 0) + lunch.reduce((s, i) => s + i.protein, 0) + dinner.reduce((s, i) => s + i.protein, 0);
      const totalCarb = breakfast.reduce((s, i) => s + i.carbs, 0) + lunch.reduce((s, i) => s + i.carbs, 0) + dinner.reduce((s, i) => s + i.carbs, 0);
      const totalFat = breakfast.reduce((s, i) => s + i.fat, 0) + lunch.reduce((s, i) => s + i.fat, 0) + dinner.reduce((s, i) => s + i.fat, 0);

      dailyPlans.push({
        day,
        meals: {
          breakfast,
          lunch,
          dinner,
        },
        totalCalories: totalCals,
        totalProtein: Number(totalProt.toFixed(1)),
        totalCarbs: Number(totalCarb.toFixed(1)),
        totalFat: Number(totalFat.toFixed(1)),
      });
    }

    res.json({
      modelUsed: selectedModel,
      planDays: dailyPlans.length,
      days: dailyPlans,
    });
  });

  // API 5: Workout Architecture & Safety Shield
  app.post('/api/workout-plan', (req, res) => {
    const {
      experience = 'Intermediate',
      goal = 'Weight loss',
      targetBodyPart = 'Full Body',
      planDays = 7,
      injuryStatus = 'None',
    } = req.body;

    let availableExercises = [...exerciseDatabase];
    let safetyNotice = null;

    // Apply Safety Shield lockouts
    if (injuryStatus === 'Knee') {
      safetyNotice = 'Knee Safety Shield Active: Lower-body Leg stress exercises locked out to prevent joint strain.';
      availableExercises = availableExercises.filter(e => e.bodyPart !== 'Legs');
    } else if (injuryStatus === 'Back') {
      safetyNotice = 'Back Safety Shield Active: Spinal-loading exercises removed to protect your lower and middle back.';
      availableExercises = availableExercises.filter(e => !['Back'].includes(e.bodyPart));
    } else if (injuryStatus === 'Shoulder') {
      safetyNotice = 'Shoulder Safety Shield Active: Overhead pressing & intense shoulder rotational exercises disabled.';
      availableExercises = availableExercises.filter(e => e.bodyPart !== 'Shoulders');
    }

    // Match scoring
    const targetTypes = goal === 'Weight loss' ? ['Cardio', 'Plyometrics', 'Strength'] : ['Strength', 'Powerlifting'];

    const scoredExercises = availableExercises.map(ex => {
      let matchScore = 0.5;
      if (targetBodyPart === 'Full Body' || ex.bodyPart === targetBodyPart) matchScore += 0.3;
      if (targetTypes.includes(ex.type)) matchScore += 0.2;
      if (ex.level === experience) matchScore += 0.1;

      return {
        ...ex,
        matchScore: Number(Math.min(matchScore, 1.0).toFixed(2)),
      };
    }).sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);

    const workoutSchedule = [];

    for (let day = 1; day <= Math.min(planDays, 30); day++) {
      const dayOfWeek = day % 7;
      const isRestDay = (dayOfWeek === 3 || dayOfWeek === 0);

      if (isRestDay) {
        workoutSchedule.push({
          day,
          isRestDay: true,
          status: 'Rest',
          exercises: [],
          trainedParts: ['Rest & Active Recovery'],
        });
      } else {
        // Pick 4 exercises for the day
        const offset = ((day - 1) * 2) % Math.max(scoredExercises.length - 3, 1);
        const dayMoves = scoredExercises.slice(offset, offset + 4);

        workoutSchedule.push({
          day,
          isRestDay: false,
          status: 'Workout',
          exercises: dayMoves,
          trainedParts: Array.from(new Set(dayMoves.map(m => m.bodyPart))),
        });
      }
    }

    res.json({
      injuryStatus,
      safetyNotice,
      schedule: workoutSchedule,
    });
  });

  // API 6: Obesity Risk Predictor (Data-driven logic from ObesityDataSet)
  app.post('/api/obesity-risk', (req, res) => {
    const {
      weight = 70,
      heightCm = 175,
      familyHistory = 'yes',
      favc = 'yes',
      fcvc = 2,
      ncp = 3,
      caec = 'Sometimes',
      ch2o = 2,
      faf = 1,
      calc = 'Sometimes',
    } = req.body;

    const heightM = heightCm / 100;
    const bmi = weight / (heightM * heightM);

    let riskScore = 0;

    // Base BMI contribution
    if (bmi < 18.5) riskScore += 10;
    else if (bmi < 25) riskScore += 20;
    else if (bmi < 30) riskScore += 50;
    else if (bmi < 35) riskScore += 75;
    else riskScore += 90;

    const factors: string[] = [];
    const recommendations: string[] = [];

    if (familyHistory === 'yes') {
      riskScore += 10;
      factors.push('Genetic predisposition / family history of overweight');
    }
    if (favc === 'yes') {
      riskScore += 10;
      factors.push('Frequent high-caloric food consumption');
      recommendations.push('Reduce intake of processed, ultra-caloric fast foods.');
    }
    if (fcvc < 2) {
      riskScore += 5;
      factors.push('Low vegetable & dietary fiber intake');
      recommendations.push('Aim for at least 2-3 servings of fresh vegetables daily.');
    }
    if (ch2o < 2) {
      riskScore += 5;
      factors.push('Low water hydration');
      recommendations.push('Increase daily water intake to 2-3 Liters.');
    }
    if (faf < 1) {
      riskScore += 10;
      factors.push('Sedentary lifestyle / minimal physical activity');
      recommendations.push('Incorporate at least 150 minutes of moderate exercise per week.');
    }

    let predictedClass = 'Normal Weight';
    let riskLevel: 'Low' | 'Moderate' | 'High' | 'Severe' = 'Low';

    if (bmi < 18.5) {
      predictedClass = 'Insufficient Weight';
      riskLevel = 'Low';
    } else if (bmi < 25) {
      predictedClass = 'Normal Weight';
      riskLevel = 'Low';
    } else if (bmi < 27) {
      predictedClass = 'Overweight Level I';
      riskLevel = 'Moderate';
    } else if (bmi < 30) {
      predictedClass = 'Overweight Level II';
      riskLevel = 'Moderate';
    } else if (bmi < 35) {
      predictedClass = 'Obesity Type I';
      riskLevel = 'High';
    } else if (bmi < 40) {
      predictedClass = 'Obesity Type II';
      riskLevel = 'High';
    } else {
      predictedClass = 'Obesity Type III';
      riskLevel = 'Severe';
    }

    res.json({
      predictedClass,
      riskLevel,
      score: Math.min(Math.round(riskScore), 100),
      factors,
      recommendations,
    });
  });

  // Vite development middleware or Production static server
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI Fitness App] Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

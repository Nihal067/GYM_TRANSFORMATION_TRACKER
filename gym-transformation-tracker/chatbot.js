// ============================================================
//  FitAI — Dashboard-Aware Chatbot with Conversation Memory
// ============================================================

const fitAI = {

    // ── Conversation memory (last 10 turns) ──────────────────
    memory: [],
    lastTopic: null,
    awaitingAnswer: null,  // tracks what question bot asked last

    // ── Read live dashboard data ──────────────────────────────
    getContext() {
        const ctx = {
            hasData: entries.length > 0,
            name: currentUser ? currentUser.name.split(' ')[0] : 'there',
            age: currentUser ? currentUser.age : null,
            gender: currentUser ? currentUser.gender : null,
        };
        if (ctx.hasData) {
            const sorted = [...entries].sort((a, b) => new Date(a.date) - new Date(b.date));
            const latest = sorted[sorted.length - 1];
            const first = sorted[0];
            ctx.latestBMI = latest.bmi;
            ctx.latestWeight = latest.weight;
            ctx.latestHeight = latest.height;
            ctx.bmiCategory = getBMICategory(latest.bmi).text;
            ctx.bmiChange = Math.round((latest.bmi - first.bmi) * 10) / 10;
            ctx.weightChange = Math.round((latest.weight - first.weight) * 10) / 10;
            ctx.totalEntries = entries.length;
            ctx.daysActive = getDaysActive();
            ctx.bmiTrend = ctx.bmiChange < -0.1 ? 'improving 📉' : ctx.bmiChange > 0.1 ? 'increasing 📈' : 'stable ➡️';
            // Calorie & protein targets based on real weight
            const w = ctx.latestWeight;
            if (ctx.bmiCategory === 'Underweight') {
                ctx.calories = Math.round(w * 38); ctx.protein = Math.round(w * 2.0);
            } else if (ctx.bmiCategory === 'Normal') {
                ctx.calories = Math.round(w * 33); ctx.protein = Math.round(w * 1.8);
            } else {
                ctx.calories = Math.round(w * 28); ctx.protein = Math.round(w * 2.2);
            }
        }
        return ctx;
    },

    // ── Push to memory ────────────────────────────────────────
    remember(role, text) {
        this.memory.push({ role, text: text.toLowerCase() });
        if (this.memory.length > 10) this.memory.shift();
    },

    // ── Get last N user messages ──────────────────────────────
    recentUserText(n = 3) {
        return this.memory.filter(m => m.role === 'user').slice(-n).map(m => m.text).join(' ');
    },

    // ── Detect follow-up intent from memory ───────────────────
    detectFollowUp(q) {
        const followUps = ['more', 'tell me', 'what else', 'and', 'also', 'next', 'continue', 'go on', 'elaborate', 'explain', 'details', 'then what', 'after that'];
        return followUps.some(f => q.includes(f));
    },

    // ── Personalized welcome (called on first open) ───────────
    getWelcome() {
        const c = this.getContext();
        if (!c.hasData) {
            return `👋 Hey <b>${c.name}!</b> I'm your <b>FitAI Coach</b> 🤖<br><br>
I can see you haven't logged any measurements yet.<br>
➡️ Add your weight & height in <b>"Record Weekly Measurement"</b> above so I can give you a <b>100% personalized</b> plan!<br><br>
Meanwhile, what's your fitness goal?<br>
💪 Muscle &nbsp;|&nbsp; 🔥 Fat Loss &nbsp;|&nbsp; ⚡ Stamina &nbsp;|&nbsp; 🏠 Home Workout`;
        }
        const trend = c.bmiChange < 0 ? `improved by ${Math.abs(c.bmiChange)} pts 🎉` : c.bmiChange > 0 ? `increased by ${c.bmiChange} pts` : `stable ➡️`;
        return `👋 Hey <b>${c.name}!</b> Welcome back! 🤖<br><br>
📊 <b>Your Dashboard Summary:</b><br>
• Current BMI: <b>${c.latestBMI}</b> (${c.bmiCategory})<br>
• Weight: <b>${c.latestWeight} kg</b> &nbsp;|&nbsp; Height: <b>${c.latestHeight} cm</b><br>
• BMI has <b>${trend}</b> since you started<br>
• Tracking for <b>${c.daysActive} days</b> (${c.totalEntries} entries)<br><br>
What would you like to work on today?<br>
💪 Build Muscle &nbsp;|&nbsp; 🔥 Lose Fat &nbsp;|&nbsp; ⚡ Stamina &nbsp;|&nbsp; 📋 Full Plan`;
    },

    // ── Personalized plan generator ───────────────────────────
    getPlan(goal) {
        const c = this.getContext();
        const n = c.name;
        const w = c.hasData ? c.latestWeight : 70;
        const prot = c.hasData ? c.protein : 140;
        const kcal = c.hasData ? c.calories : 2400;
        const bmiNote = c.hasData
            ? `<br>📊 <i>Based on your BMI of <b>${c.latestBMI}</b> (${c.bmiCategory}) and weight of <b>${w}kg</b></i><br>`
            : '';

        if (goal === 'muscle') {
            this.lastTopic = 'muscle';
            return `💪 <b>${n}'s Personalized Muscle Building Plan</b>${bmiNote}<br>
<b>━━━ 📅 WEEKLY WORKOUT ━━━</b><br>
🔵 <b>Mon – Chest & Triceps</b><br>
• Bench Press 4×8 | Incline DB Press 3×10 | Cable Flyes 3×12<br>
• Skull Crushers 3×10 | Tricep Pushdown 3×15<br>
🔴 <b>Tue – Back & Biceps</b><br>
• Deadlifts 4×5 | Pull-ups 4×8 | Barbell Rows 3×10<br>
• Barbell Curls 3×10 | Hammer Curls 3×12<br>
🟡 <b>Wed – REST / 20 min walk</b><br>
🟢 <b>Thu – Shoulders</b><br>
• OHP 4×8 | Lateral Raises 4×15 | Face Pulls 3×20 | Shrugs 3×15<br>
🟣 <b>Fri – Legs</b><br>
• Squats 4×8 | Leg Press 3×12 | RDL 3×10 | Hip Thrusts 3×12 | Calf Raises 4×20<br>
🟠 <b>Sat – Arms & Core</b><br>
• Incline Curls 3×12 | Dips 3×12 | Plank 3×60s | Leg Raises 3×12<br>
⚪ <b>Sun – FULL REST</b><br><br>
<b>━━━ 🥗 YOUR DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>7AM</b> – 500ml water + 10 almonds<br>
🍳 <b>8AM</b> – 4 eggs + 2 toast + 1 banana + milk <i>(~600 kcal | 45g P)</i><br>
🥗 <b>11AM</b> – Greek yogurt + nuts <i>(~300 kcal | 20g P)</i><br>
🍚 <b>1:30PM</b> – 200g chicken + brown rice + dal + salad <i>(~700 kcal | 55g P)</i><br>
🍌 <b>4PM</b> – Banana + peanut butter <i>(~300 kcal)</i><br>
🥤 <b>Post-workout</b> – Whey shake + milk <i>(~350 kcal | 40g P)</i><br>
🌙 <b>8:30PM</b> – Paneer/fish + 2 chapati + dal <i>(~600 kcal | 45g P)</i><br>
🌛 <b>10:30PM</b> – Warm milk + creatine 5g<br><br>
💊 <b>Supplements:</b> Creatine 5g/day, Whey post-workout, Vit D3<br><br>
Would you like me to explain <b>any specific exercise</b> or adjust the diet for <b>vegetarian/vegan</b>? 🤔`;
        }

        if (goal === 'fatloss') {
            this.lastTopic = 'fatloss';
            return `🔥 <b>${n}'s Personalized Fat Loss Plan</b>${bmiNote}<br>
<b>━━━ 📅 WEEKLY WORKOUT ━━━</b><br>
🔵 <b>Mon – Upper Body + HIIT</b><br>
• Push-ups 4×15 | DB Rows 3×12 | OHP 3×12<br>
• HIIT: 30s sprint / 90s walk × 8 rounds<br>
🔴 <b>Tue – Lower Body + Cardio</b><br>
• Squats 4×15 | Lunges 3×12 | Glute Bridges 3×20<br>
• 30 min brisk walk / cycling<br>
🟡 <b>Wed – 45 min walk or jog</b><br>
🟢 <b>Thu – Full Body Circuit</b><br>
• Burpees 3×10 | Mountain Climbers 3×30s | Jump Squats 3×15 | Plank 3×45s<br>
🟣 <b>Fri – Strength + HIIT 20 min</b><br>
• Deadlifts 3×10 | Bench 3×12 | Pull-ups 3×8<br>
🟠 <b>Sat – 45 min walk + yoga/stretch</b><br>
⚪ <b>Sun – REST</b><br><br>
<b>━━━ 🥗 YOUR DEFICIT DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>7AM</b> – 500ml warm water + lemon<br>
🍳 <b>8AM</b> – 3 egg whites + 1 egg omelette + oats + berries <i>(~400 kcal | 30g P)</i><br>
🥗 <b>11AM</b> – Apple + 20g almonds <i>(~200 kcal)</i><br>
🍚 <b>1:30PM</b> – 150g grilled chicken + brown rice + salad + dal <i>(~500 kcal | 45g P)</i><br>
🍌 <b>4PM</b> – Banana or curd <i>(~150 kcal)</i><br>
🥤 <b>Post-workout</b> – Whey + water <i>(~120 kcal | 25g P)</i><br>
🌙 <b>8PM</b> – Grilled fish/tofu + veggies + 1 chapati <i>(~400 kcal | 35g P)</i><br>
❌ <b>Avoid:</b> Sugar, fried food, alcohol, packaged snacks<br>
💧 <b>Water:</b> 4+ liters/day<br><br>
Do you want a <b>vegetarian version</b> or tips on <b>how to do HIIT</b>? 🤔`;
        }

        if (goal === 'beginner') {
            this.lastTopic = 'beginner';
            return `🏋️ <b>${n}'s Beginner Gym Plan</b>${bmiNote}<br>
<b>━━━ 📅 3-DAY FULL BODY SPLIT ━━━</b><br>
🔵 <b>Mon – Day A</b><br>
• Squat 3×8 | Bench Press 3×8 | Barbell Row 3×8 | Plank 3×30s<br>
🔴 <b>Wed – Day B</b><br>
• Deadlift 3×5 | OHP 3×8 | Lat Pulldown 3×10 | Leg Press 3×10<br>
🟢 <b>Fri – Day A (repeat, add 2.5kg)</b><br>
🟡 <b>Tue/Thu/Sat – 20–30 min walk</b><br>
⚪ <b>Sun – REST</b><br><br>
<b>━━━ 🥗 BEGINNER DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>7AM</b> – Water + almonds<br>
🍳 <b>8AM</b> – 3 eggs + 2 toast + milk <i>(~500 kcal | 35g P)</i><br>
🥗 <b>11AM</b> – Fruit + nuts <i>(~200 kcal)</i><br>
🍚 <b>1:30PM</b> – 2 chapati + dal + sabzi + curd + 100g chicken/paneer <i>(~600 kcal | 35g P)</i><br>
🍌 <b>4:30PM</b> – Banana + peanut butter <i>(~250 kcal)</i><br>
🥤 <b>Post-workout</b> – Whey or milk + banana <i>(~300 kcal | 25g P)</i><br>
🌙 <b>8:30PM</b> – Dal + 2 chapati + sabzi <i>(~500 kcal | 25g P)</i><br><br>
Are you going to a gym or working out at <b>home</b>? I can customize further! 🤔`;
        }

        if (goal === 'stamina') {
            this.lastTopic = 'stamina';
            return `⚡ <b>${n}'s Stamina Building Plan</b>${bmiNote}<br>
<b>━━━ 📅 8-WEEK CARDIO PROGRAM ━━━</b><br>
🔵 <b>Week 1–2:</b> 30 min brisk walk Mon/Wed/Fri<br>
🔴 <b>Week 3–4:</b> 20 min jog Mon/Wed/Fri<br>
🟢 <b>Week 5–6:</b> 30 min run + HIIT 20 min Tue/Thu<br>
🟣 <b>Week 7–8:</b> 40 min run + HIIT 25 min + Sat long run 60 min<br><br>
💪 <b>Strength (3×/week):</b> Squats 3×15 | Push-ups 3×15 | Plank 3×45s<br><br>
<b>━━━ 🥗 STAMINA DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>6AM</b> – Water + banana (pre-run fuel)<br>
🍳 <b>7:30AM</b> – Oats + milk + honey + 2 eggs <i>(~500 kcal | 25g P)</i><br>
🥗 <b>11AM</b> – PB sandwich (whole wheat) <i>(~300 kcal)</i><br>
🍚 <b>1:30PM</b> – Rice + dal + chicken/fish + salad <i>(~700 kcal | 40g P)</i><br>
🍌 <b>4PM</b> – Banana + dates + water <i>(~200 kcal)</i><br>
🥤 <b>Post-workout</b> – Coconut water + whey <i>(~250 kcal | 25g P)</i><br>
🌙 <b>8:30PM</b> – 2 chapati + dal + sabzi + curd <i>(~500 kcal | 25g P)</i><br>
💧 <b>Water:</b> 4–5 liters/day<br><br>
What week are you starting from? I'll tailor the plan! 🤔`;
        }

        if (goal === 'weightgain') {
            this.lastTopic = 'weightgain';
            return `🍽️ <b>${n}'s Weight Gain Plan</b>${bmiNote}<br>
<b>━━━ 📅 WEEKLY WORKOUT ━━━</b><br>
🔵 <b>Mon – Upper:</b> Bench 4×8 | OHP 3×8 | Rows 3×10 | Pull-ups 3×8<br>
🔴 <b>Tue – Lower:</b> Squats 4×8 | Leg Press 3×12 | RDL 3×10 | Calf Raises 4×20<br>
🟡 <b>Wed – REST (eat big!)</b><br>
🟢 <b>Thu – Upper:</b> Incline Press 4×10 | Lateral Raises 4×15 | Cable Rows 3×12<br>
🟣 <b>Fri – Lower + Core:</b> Deadlifts 4×5 | Split Squats 3×10 | Plank 3×60s<br>
⚪ <b>Sat/Sun – REST</b><br><br>
<b>━━━ 🥗 HIGH-CALORIE DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal + 400} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>7AM</b> – Whole milk 500ml + 10 almonds + 5 walnuts <i>(~350 kcal)</i><br>
🍳 <b>8AM</b> – 4 eggs + 3 toast + milk + banana <i>(~750 kcal | 45g P)</i><br>
🥗 <b>11AM</b> – PB 3tbsp + 2 bread + milk <i>(~500 kcal | 20g P)</i><br>
🍚 <b>1:30PM</b> – 3 cups rice + 200g chicken + dal + curd <i>(~900 kcal | 55g P)</i><br>
🍌 <b>4PM</b> – Mass gainer or banana + PB + milk <i>(~400 kcal)</i><br>
🥤 <b>Post-workout</b> – Whey 2 scoops + 400ml milk <i>(~500 kcal | 50g P)</i><br>
🌙 <b>8:30PM</b> – 250g paneer/chicken + 3 chapati + dal + milk <i>(~800 kcal | 55g P)</i><br>
🌛 <b>10:30PM</b> – Warm milk + honey <i>(~200 kcal)</i><br><br>
💊 Creatine 5g/day, Whey, Mass gainer (optional)<br><br>
Are you vegetarian? I can swap the non-veg items! 🤔`;
        }

        if (goal === 'home') {
            this.lastTopic = 'home';
            return `🏠 <b>${n}'s Home Workout Plan (No Equipment)</b>${bmiNote}<br>
<b>━━━ 📅 5-DAY HOME WORKOUT ━━━</b><br>
🔵 <b>Mon – Chest & Triceps:</b> Push-ups 4×20 | Wide Push-ups 3×15 | Diamond Push-ups 3×12 | Chair Dips 3×15<br>
🔴 <b>Tue – Legs & Glutes:</b> Squats 4×20 | Jump Squats 3×15 | Lunges 3×15 | Glute Bridges 4×20 | Wall Sit 3×45s<br>
🟡 <b>Wed – Core & Cardio:</b> Plank 4×60s | Crunches 3×20 | Mountain Climbers 3×30s | Burpees 3×10<br>
🟢 <b>Thu – Back & Biceps:</b> Superman 3×15 | Doorframe Rows 3×12 | Good Mornings 3×15<br>
🟣 <b>Fri – Full Body HIIT:</b> Burpees 3×10 | Jump Squats 3×15 | Push-ups 3×15 | High Knees 3×30s<br>
⚪ <b>Sat/Sun – REST or 30 min walk</b><br><br>
<b>━━━ 🥗 HOME DIET CHART ━━━</b><br>
🎯 Target: <b>${kcal} kcal/day | ${prot}g protein/day</b><br><br>
🌅 <b>7AM</b> – Water + almonds<br>
🍳 <b>8AM</b> – Eggs + oats + milk <i>(~500 kcal)</i><br>
🥗 <b>11AM</b> – Fruit + curd <i>(~200 kcal)</i><br>
🍚 <b>1:30PM</b> – Rice/chapati + dal + chicken/paneer <i>(~600 kcal)</i><br>
🍌 <b>4:30PM</b> – Banana + peanut butter <i>(~250 kcal)</i><br>
🥤 <b>6PM</b> – Protein shake or milk + banana <i>(~300 kcal)</i><br>
🌙 <b>8:30PM</b> – Dal + chapati + sabzi <i>(~500 kcal)</i><br><br>
How many days per week can you commit? I'll adjust the schedule! 🤔`;
        }

        // No specific goal detected — ask
        this.awaitingAnswer = 'goal';
        return `📋 <b>I'll create your personalized plan!</b><br><br>
${c.hasData ? `I can see your BMI is <b>${c.latestBMI}</b> (${c.bmiCategory}). ` : ''}What is your main goal?<br><br>
1️⃣ 💪 Build Muscle<br>
2️⃣ 🔥 Lose Fat / Slim Down<br>
3️⃣ 🏋️ Beginner (just starting out)<br>
4️⃣ ⚡ Build Stamina / Cardio<br>
5️⃣ 🍽️ Gain Weight (underweight)<br>
6️⃣ 🏠 Home Workout (no gym)<br><br>
Just type the number or the goal! 🎯`;
    },

    // ── Knowledge base (quick Q&A) ────────────────────────────
    kb: [
        { keys: ['hello', 'hi', 'hey', 'namaste', 'hii', 'helo', 'good morning', 'good evening', 'start', 'help'], reply: null, dynamic: 'welcome' },
        { keys: ['bmi', 'body mass index', 'my bmi', 'check bmi', 'what is my bmi'], reply: null, dynamic: 'bmi' },
        { keys: ['protein', 'how much protein', 'protein intake', 'protein shake', 'whey', 'protein food'], reply: null, dynamic: 'protein' },
        {
            keys: ['build muscle', 'gain muscle', 'muscle growth', 'hypertrophy', 'bulk', 'bulking', 'mass'],
            reply: `💪 <b>Muscle Building Basics:</b><br>1️⃣ Progressive overload (add weight weekly)<br>2️⃣ Protein: 1.6–2.2g/kg bodyweight<br>3️⃣ Caloric surplus: +200–300 kcal/day<br>4️⃣ Sleep 7–9 hrs (muscle grows during rest)<br>5️⃣ Compound lifts: Squat, Bench, Deadlift, OHP, Rows<br><br>Want me to create your <b>full personalized muscle plan</b>? Just say "give me a muscle plan"! 💪`
        },
        {
            keys: ['lose weight', 'fat loss', 'burn fat', 'slim', 'cut', 'cutting', 'reduce weight', 'weight loss'],
            reply: `🔥 <b>Fat Loss Basics:</b><br>1️⃣ Caloric deficit: 300–500 kcal below maintenance<br>2️⃣ High protein: 1.8–2.2g/kg (preserves muscle)<br>3️⃣ Cardio: 30–45 min daily + HIIT 3×/week<br>4️⃣ Strength train to preserve muscle<br>5️⃣ Safe rate: 0.5–1 kg/week<br><br>Want your <b>full personalized fat loss plan</b>? Say "give me a fat loss plan"! 🔥`
        },
        {
            keys: ['diet', 'eat', 'food', 'nutrition', 'meal', 'what to eat', 'healthy eating', 'calories', 'meal plan'],
            reply: `🥗 <b>Diet Fundamentals:</b><br>🍗 Protein: Chicken, eggs, fish, paneer, dal, tofu<br>🍚 Carbs: Brown rice, oats, sweet potato, whole wheat<br>🥑 Fats: Nuts, olive oil, avocado, fatty fish<br>🥦 Veggies: 3–5 servings/day<br>💧 Water: 3–4 liters/day<br><br>Want a <b>full personalized diet chart</b>? Say "give me a diet plan"! 🥗`
        },
        {
            keys: ['sleep', 'rest', 'recovery', 'insomnia'],
            reply: `😴 <b>Sleep for Fitness:</b><br>• Aim for 7–9 hrs/night<br>• No screens 1 hr before bed<br>• Keep room cool (18–20°C)<br>• Avoid caffeine after 2 PM<br>• Muscle repair & HGH release happen during deep sleep<br>• Poor sleep = +cortisol = fat gain + muscle loss`
        },
        {
            keys: ['supplement', 'creatine', 'bcaa', 'pre workout', 'vitamin', 'omega', 'whey protein'],
            reply: `💊 <b>Supplements Worth Taking:</b><br>✅ Creatine monohydrate – 5g/day (proven strength boost)<br>✅ Whey protein – convenient protein source<br>✅ Vitamin D3 – 2000–4000 IU/day<br>✅ Omega-3 – 2–3g EPA+DHA<br>✅ Caffeine – 3–6mg/kg pre-workout<br>❌ Skip: Fat burners, most BCAAs, testosterone boosters`
        },
        {
            keys: ['abs', 'six pack', 'core', 'belly fat', 'stomach', 'flat stomach'],
            reply: `🎯 <b>Getting Abs:</b><br>💡 Abs are made in the kitchen — you need low body fat (men &lt;12%, women &lt;20%)<br><br>Best exercises: Plank 3×60s | Hanging Leg Raises 3×12 | Ab Wheel 3×10 | Dead Bug 3×10<br><br>🔥 To reveal abs: Caloric deficit + High protein + Cardio 3–5×/week<br>❌ Spot reduction is a myth`
        },
        {
            keys: ['height', 'grow taller', 'increase height', 'tall'],
            reply: `📏 <b>Height Tips:</b><br>• Height is genetic & stops after puberty (18–21 yrs)<br>• Posture adds 2–3 cm: Hang from bar 30–60s/day, Cobra pose, Strengthen core<br>• Nutrition: Calcium, Vitamin D, Zinc<br>• Sleep 8–10 hrs (HGH peaks during deep sleep)<br>• Best sports: Swimming, Basketball, Skipping`
        },
        {
            keys: ['motivation', 'lazy', 'not motivated', 'discipline', 'consistency', 'give up'],
            reply: `🔥 <b>Stay Motivated:</b><br>💡 Motivation is temporary. Discipline is permanent.<br><br>• Set a specific goal with a deadline<br>• Track progress weekly (photos + measurements)<br>• Find a workout partner<br>• Schedule workouts like meetings<br>• The 2-minute rule: just start for 2 min<br><br>🧠 You never regret a workout. You always regret skipping one.`
        },
        {
            keys: ['pain', 'injury', 'sore', 'doms', 'hurt', 'ache', 'joint'],
            reply: `⚠️ <b>Pain & Soreness Guide:</b><br>🔴 Sharp/sudden pain = Stop immediately<br>🟡 DOMS (24–72 hrs after) = Normal, light movement helps<br>🟢 Pump/burn during exercise = Normal<br><br>For DOMS: Rest 48–72 hrs, ice/heat, foam roll<br>🏥 See a doctor if: sharp pain, swelling, persists &gt;1 week`
        },
        {
            keys: ['water', 'hydration', 'drink water', 'dehydration'],
            reply: `💧 <b>Hydration:</b><br>• Daily target: 3–4 liters<br>• 500ml on waking | 500ml pre-workout | Sip every 15–20 min during exercise<br>• Signs of dehydration: dark urine, headache, fatigue, cramps<br>• Pale yellow urine = well hydrated ✅`
        },
        {
            keys: ['warm up', 'warmup', 'cool down', 'cooldown', 'before workout', 'after workout'],
            reply: `🔥 <b>Warm-Up & Cool-Down:</b><br><b>Warm-Up (5–10 min):</b> 5 min light cardio + leg swings, arm circles, hip circles, bodyweight squats<br><br><b>Cool-Down (5–10 min):</b> 5 min slow walk + static stretches (quad, hamstring, hip flexor, chest, shoulder) 30–60 sec each<br><br>⚠️ Skipping warm-up = #1 cause of gym injuries`
        },
        {
            keys: ['yoga', 'flexibility', 'stretch', 'stretching', 'mobility'],
            reply: `🧘 <b>Yoga & Flexibility:</b><br>Morning (10 min): Cat-cow ×10 | Downward dog 30s | Hip flexor stretch 30s each | Thoracic rotation ×10<br><br>Post-workout: Quad, hamstring, pigeon pose 30–60s each | Child's pose 60s<br><br>💡 Hold stretches 30–60s. Never bounce. Breathe deeply.`
        },
        {
            keys: ['indian', 'desi', 'vegetarian', 'veg diet', 'paneer', 'dal', 'chapati'],
            reply: `🇮🇳 <b>Indian Fitness Diet:</b><br>🌅 Morning: Warm water + 10 almonds + eggs/paneer<br>🍳 Breakfast: Oats/poha + milk/curd<br>🍚 Lunch: 2 chapati + dal + sabzi + curd + salad<br>🍌 Pre-workout: Banana + peanut butter<br>🌙 Dinner: Dal + sabzi + 1 chapati<br><br>🌱 Best veg proteins: Soya chunks (52g/100g), Paneer (18g), Curd, Dal, Rajma, Tofu`
        },
        {
            keys: ['thank', 'thanks', 'great', 'awesome', 'helpful', 'good', 'nice', 'perfect', 'amazing'],
            reply: `😊 You're welcome! Keep pushing — every rep counts! 💪<br><br>Ask me anything else about fitness, diet, or your personalized plan! 🤖`
        },
        {
            keys: ['overweight', 'obese', 'fat', 'heavy'],
            reply: `💪 <b>For Overweight/Obese:</b><br>1️⃣ Start with low-impact cardio: walking 30–45 min/day<br>2️⃣ Caloric deficit: 300–500 kcal below maintenance<br>3️⃣ High protein diet to preserve muscle<br>4️⃣ Strength training 3×/week<br>5️⃣ Sleep 7–9 hrs<br><br>Want your <b>full personalized fat loss plan</b>? Say "give me a fat loss plan"! 🔥`
        },
        {
            keys: ['underweight', 'skinny', 'thin', 'gain weight', 'ectomorph'],
            reply: `🍽️ <b>For Underweight/Skinny:</b><br>1️⃣ Caloric surplus: +300–500 kcal/day<br>2️⃣ Protein: 1.6–2.2g/kg bodyweight<br>3️⃣ Strength train 3–4×/week<br>4️⃣ Calorie-dense foods: nuts, nut butter, whole milk, eggs, rice<br>5️⃣ Sleep 8+ hrs<br><br>Want your <b>full weight gain plan</b>? Say "give me a weight gain plan"! 🍽️`
        },
        {
            keys: ['hiit', 'high intensity', 'interval', 'tabata', 'circuit'],
            reply: `🔥 <b>HIIT Training:</b><br>Classic: 30s max effort → 90s rest × 8 rounds<br>Tabata: 20s work → 10s rest × 8 rounds<br><br>Best exercises: Burpees, Jump squats, Mountain climbers, Sprints<br><br>Benefits: Burns 25–30% more calories than steady cardio | Afterburn (EPOC) for 24 hrs | Improves VO2 max fast<br>⚠️ Max 3×/week — rest matters`
        },
        {
            keys: ['home workout', 'no gym', 'no equipment', 'bodyweight', 'calisthenics'],
            reply: `🏠 <b>Home Workout Basics:</b><br>Full body circuit (4 rounds): Push-ups 15 | Squats 20 | Plank 45s | Lunges 12 each | Burpees 10 | Mountain Climbers 30s<br><br>Want your <b>full home workout plan + diet chart</b>? Say "give me a home workout plan"! 🏠`
        },
    ],

    // ── Dynamic KB responses ──────────────────────────────────
    getDynamic(type) {
        const c = this.getContext();
        if (type === 'welcome') return this.getWelcome();
        if (type === 'bmi') {
            if (!c.hasData) return `📊 No measurements logged yet! Add your weight & height in <b>"Record Weekly Measurement"</b> above, then ask me again. 📝`;
            return `📊 <b>Your BMI Analysis, ${c.name}:</b><br><br>
• Current BMI: <b>${c.latestBMI}</b> (${c.bmiCategory})<br>
• Weight: <b>${c.latestWeight} kg</b> | Height: <b>${c.latestHeight} cm</b><br>
• BMI trend: <b>${c.bmiTrend}</b> (${c.bmiChange > 0 ? '+' : ''}${c.bmiChange} since start)<br>
• Tracking: <b>${c.daysActive} days</b> | <b>${c.totalEntries} entries</b><br><br>
${{ Underweight: '⚠️ You are underweight. Focus on caloric surplus + strength training. Want a <b>weight gain plan</b>?', Normal: '✅ Healthy BMI! Focus on building strength & maintaining. Want a <b>muscle building plan</b>?', Overweight: '⚠️ Slightly overweight. A caloric deficit + cardio will help. Want a <b>fat loss plan</b>?', Obese: '🚨 BMI suggests obesity. Start with walking + clean diet. Want a <b>fat loss plan</b>?' }[c.bmiCategory]}`;
        }
        if (type === 'protein') {
            if (!c.hasData) return `🍗 <b>Protein Intake:</b><br>• Muscle building: 1.6–2.2g/kg<br>• Fat loss: 1.8–2.4g/kg<br>• General: 1.2–1.6g/kg<br><br>Log your weight to get your exact target! 📝`;
            return `🍗 <b>Your Protein Target, ${c.name}:</b><br><br>
Based on your weight of <b>${c.latestWeight}kg</b>:<br>
• Daily protein target: <b>${c.protein}g/day</b><br>
• Per meal (5 meals): <b>${Math.round(c.protein / 5)}g per meal</b><br><br>
<b>Best sources:</b><br>
• Chicken breast (31g/100g) | Tuna (30g/100g)<br>
• Eggs (6g each) | Paneer (18g/100g)<br>
• Greek yogurt (10g/100g) | Soya chunks (52g/100g)<br>
• Whey protein (25g/scoop)<br><br>
Spread across 4–5 meals for best absorption! ⏰`;
        }
        return null;
    },

    // ── Main reply engine ─────────────────────────────────────
    getReply(input) {
        const q = input.toLowerCase().trim();
        this.remember('user', q);

        // 1. Handle awaiting answer (bot asked a question)
        if (this.awaitingAnswer === 'goal') {
            this.awaitingAnswer = null;
            if (q.includes('1') || q.includes('muscle') || q.includes('bulk')) return this.getPlan('muscle');
            if (q.includes('2') || q.includes('fat') || q.includes('lose') || q.includes('slim')) return this.getPlan('fatloss');
            if (q.includes('3') || q.includes('beginner') || q.includes('start')) return this.getPlan('beginner');
            if (q.includes('4') || q.includes('stamina') || q.includes('cardio') || q.includes('endurance')) return this.getPlan('stamina');
            if (q.includes('5') || q.includes('weight gain') || q.includes('skinny') || q.includes('underweight')) return this.getPlan('weightgain');
            if (q.includes('6') || q.includes('home') || q.includes('no gym')) return this.getPlan('home');
        }

        if (this.awaitingAnswer === 'veg') {
            this.awaitingAnswer = null;
            if (q.includes('yes') || q.includes('veg') || q.includes('vegetarian')) {
                return `🌱 <b>Vegetarian Protein Swaps:</b><br>
• Chicken → Paneer / Tofu / Soya chunks<br>
• Fish → Rajma / Chole / Lentils<br>
• Whey → Plant protein powder<br>
• Eggs (if lacto-veg) → keep them, they're great!<br><br>
Soya chunks = 52g protein/100g — the best plant protein! 💪<br>
Want me to rebuild your plan with vegetarian options?`;
            }
            return `Great! Your plan already includes non-veg options. Stick to the plan and you'll see results in 4–6 weeks! 💪`;
        }

        // 2. Plan triggers
        const planTriggers = ['plan', 'routine', 'schedule', 'program', 'chart', 'diet chart', 'full plan', 'complete', 'workout plan', 'diet plan', 'give me', 'show me', 'create', 'make me', 'suggest'];
        if (planTriggers.some(t => q.includes(t))) {
            if (q.includes('muscle') || q.includes('bulk') || q.includes('mass')) return this.getPlan('muscle');
            if (q.includes('fat') || q.includes('lose') || q.includes('slim') || q.includes('cut') || q.includes('weight loss')) return this.getPlan('fatloss');
            if (q.includes('beginner') || q.includes('start') || q.includes('new')) return this.getPlan('beginner');
            if (q.includes('stamina') || q.includes('endurance') || q.includes('cardio') || q.includes('running')) return this.getPlan('stamina');
            if (q.includes('weight gain') || q.includes('skinny') || q.includes('underweight') || q.includes('thin')) return this.getPlan('weightgain');
            if (q.includes('home') || q.includes('no gym') || q.includes('no equipment') || q.includes('bodyweight')) return this.getPlan('home');
            return this.getPlan('unknown');
        }

        // 3. Follow-up based on conversation history
        if (this.detectFollowUp(q) && this.lastTopic) {
            const followUps = {
                muscle: `💪 <b>More on Muscle Building:</b><br>
• <b>Progressive overload</b> is the #1 driver — add weight every 1–2 weeks<br>
• Train each muscle <b>2×/week</b> for maximum growth<br>
• <b>Rep ranges:</b> 6–8 for strength, 8–12 for hypertrophy, 12–15 for endurance<br>
• <b>Rest between sets:</b> 2–3 min for compound, 60–90s for isolation<br>
• <b>Deload</b> every 4–6 weeks (reduce volume by 50%)<br><br>
Want to know about <b>specific exercises</b> or <b>supplements</b>? 🤔`,
                fatloss: `🔥 <b>More on Fat Loss:</b><br>
• <b>NEAT</b> (Non-Exercise Activity Thermogenesis) — take stairs, walk more, stand at desk<br>
• <b>Protein keeps you full</b> — eat protein at every meal to reduce cravings<br>
• <b>Avoid liquid calories</b> — juice, soda, alcohol add up fast<br>
• <b>Sleep 7–9 hrs</b> — poor sleep increases ghrelin (hunger hormone) by 15%<br>
• <b>Weigh yourself</b> same time every morning for accurate tracking<br><br>
Want tips on <b>what to eat when hungry</b> or <b>how to do HIIT</b>? 🤔`,
                beginner: `🏋️ <b>More Beginner Tips:</b><br>
• <b>Form first, weight second</b> — watch YouTube tutorials for every exercise<br>
• <b>Track everything</b> — use a notebook or app to log sets/reps/weight<br>
• <b>Newbie gains</b> — beginners gain muscle fastest in the first 6 months<br>
• <b>Don't skip rest days</b> — muscles grow during recovery, not training<br>
• <b>Eat enough</b> — most beginners undereat and wonder why they don't grow<br><br>
Are you going to a gym or working out at <b>home</b>? 🤔`,
                stamina: `⚡ <b>More on Building Stamina:</b><br>
• <b>Zone 2 cardio</b> (60–70% max HR) builds aerobic base — do this most of the time<br>
• <b>Max HR</b> = 220 – your age<br>
• <b>Breathing tip</b> — breathe in for 2 steps, out for 2 steps while running<br>
• <b>Cross-train</b> — mix running, cycling, swimming to avoid overuse injuries<br>
• <b>Rest is part of training</b> — 1–2 rest days/week prevent burnout<br><br>
What's your current fitness level — can you run for 10 min non-stop? 🤔`,
                weightgain: `🍽️ <b>More on Weight Gain:</b><br>
• <b>Liquid calories</b> help if you struggle to eat enough — smoothies, whole milk, shakes<br>
• <b>Eat before bed</b> — casein protein (cottage cheese, milk) feeds muscles overnight<br>
• <b>Don't do too much cardio</b> — it burns the calories you need for gaining<br>
• <b>Track calories</b> for at least 2 weeks to know your actual intake<br>
• <b>Be patient</b> — healthy weight gain is 0.5 kg/week<br><br>
Are you vegetarian? I can suggest the best veg high-calorie foods! 🤔`,
                home: `🏠 <b>More on Home Workouts:</b><br>
• <b>Progressive overload at home</b> — add reps, slow down tempo, reduce rest time<br>
• <b>Harder push-up variations</b> — wide, diamond, decline, archer, one-arm<br>
• <b>Harder squat variations</b> — jump squats, pistol squats, Bulgarian split squats<br>
• <b>Pull movements</b> — use a doorframe pull-up bar (₹500–800) for back & biceps<br>
• <b>Resistance bands</b> — cheap and effective for adding resistance<br><br>
How many days/week can you commit to working out? 🤔`
            };
            const reply = followUps[this.lastTopic];
            if (reply) { this.remember('bot', reply); return reply; }
        }

        // 4. KB lookup
        for (const item of this.kb) {
            if (item.keys.some(k => q.includes(k))) {
                if (item.dynamic) {
                    const r = this.getDynamic(item.dynamic);
                    this.remember('bot', r);
                    return r;
                }
                this.remember('bot', item.reply);
                return item.reply;
            }
        }

        // 5. Context-aware fallback
        const c = this.getContext();
        const fallback = `🤔 I didn't quite catch that${c.name !== 'there' ? ', <b>' + c.name + '</b>' : ''}!<br><br>
${c.hasData ? `Based on your BMI of <b>${c.latestBMI}</b> (${c.bmiCategory}), I'd recommend: ${c.bmiCategory === 'Normal' ? 'a muscle building plan' : c.bmiCategory === 'Underweight' ? 'a weight gain plan' : 'a fat loss plan'}.<br><br>` : ''}
I can help with:<br>
💪 "Give me a muscle plan" &nbsp;|&nbsp; 🔥 "Give me a fat loss plan"<br>
🏋️ "Give me a beginner plan" &nbsp;|&nbsp; ⚡ "Give me a stamina plan"<br>
🏠 "Give me a home workout plan" &nbsp;|&nbsp; 📊 "What is my BMI?"<br>
🍗 "How much protein do I need?" &nbsp;|&nbsp; 💊 "What supplements should I take?"`;
        this.remember('bot', fallback);
        return fallback;
    }
};

// ── Chatbot UI ────────────────────────────────────────────────
(function initChatbot() {
    const fab = document.getElementById('chatFab');
    const win = document.getElementById('chatWindow');
    const closeBtn = document.getElementById('chatCloseBtn');
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('chatSendBtn');
    const messagesEl = document.getElementById('chatMessages');
    const chips = document.querySelectorAll('.suggestion-chip');

    if (!fab || !win) return;

    let isOpen = false;

    function updateContextBadge() {
        const badge = document.getElementById('chatContextBadge');
        if (!badge) return;
        const c = fitAI.getContext();
        if (c.hasData) {
            badge.textContent = `BMI: ${c.latestBMI} · ${c.bmiCategory}`;
            badge.style.display = 'inline-block';
        } else {
            badge.textContent = 'No data logged yet';
            badge.style.display = 'inline-block';
        }
    }

    function toggleChat() {
        isOpen = !isOpen;
        if (isOpen) {
            win.classList.add('open');
            updateContextBadge();
            if (messagesEl.children.length === 0) {
                setTimeout(() => addBotMessage(fitAI.getWelcome()), 300);
            }
            setTimeout(() => input.focus(), 350);
        } else {
            win.classList.remove('open');
        }
    }

    function addUserMessage(text) {
        const div = document.createElement('div');
        div.className = 'chat-msg user';
        div.innerHTML = `<div class="msg-avatar">👤</div><div class="msg-bubble">${escapeHtml(text)}</div>`;
        messagesEl.appendChild(div);
        scrollBottom();
    }

    function addBotMessage(html) {
        const div = document.createElement('div');
        div.className = 'chat-msg bot';
        div.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble">${html}</div>`;
        messagesEl.appendChild(div);
        scrollBottom();
    }

    function showTyping() {
        const div = document.createElement('div');
        div.className = 'chat-msg bot';
        div.id = 'typingIndicator';
        div.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
        messagesEl.appendChild(div);
        scrollBottom();
    }

    function removeTyping() { const el = document.getElementById('typingIndicator'); if (el) el.remove(); }
    function scrollBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }
    function escapeHtml(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    function handleSend() {
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        addUserMessage(text);
        showTyping();
        const delay = 700 + Math.random() * 500;
        setTimeout(() => { removeTyping(); addBotMessage(fitAI.getReply(text)); }, delay);
    }

    fab.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') handleSend(); });

    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const msg = chip.dataset.msg;
            if (!isOpen) {
                toggleChat();
                setTimeout(() => {
                    addUserMessage(msg);
                    showTyping();
                    setTimeout(() => { removeTyping(); addBotMessage(fitAI.getReply(msg)); }, 700);
                }, 450);
            } else {
                addUserMessage(msg);
                showTyping();
                setTimeout(() => { removeTyping(); addBotMessage(fitAI.getReply(msg)); }, 700);
            }
        });
    });
})();

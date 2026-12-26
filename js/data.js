// Starter data: the 2027 split, the exercise list, and common foods per 100 g.
// aliases map names from the Strong app (and the split tool) onto these exercises.
export const EXERCISES = [
  ['lat-raise', 'Wrist-Height Cable Cuff Lateral Raise', 'Side delts', 'cable lateral raise|lateral raise (cable)', 'Cable set at wrist height'],
  ['shoulder-press', 'Seated Machine / Smith Shoulder Press', 'Front delts', 'machine shoulder press|shoulder press (machine)|seated shoulder press (machine)|shoulder press (smith machine)'],
  ['pulldown', 'Wide-Grip Frontal Lat Pulldown', 'Lats', 'wide grip lat pulldown|lat pulldown (cable)|lat pulldown - wide grip (cable)|lat pulldown', "Don't need to touch bar on chest, end at mouth, bar in front of you, focus on pulling lat to side, don't lean back"],
  ['incline-press', 'Incline Converging Chest Press', 'Chest', 'incline smith machine press|incline bench press (smith machine)|incline chest press (machine)'],
  ['upper-row', 'Chest-Supported Machine Row (Upper Back)', 'Upper back', 'chest supported row|chest supported row (machine)|seated row (machine)|iso-lateral row (machine)'],
  ['lat-row', 'Chest-Supported Tight-Elbow Lat Row', 'Lats', 'close grip seated cable row|seated row (cable)|seated cable row'],
  ['pec-deck', 'Pec Deck / Machine Chest Fly', 'Chest', 'pec deck|pec deck (machine)|chest fly (machine)|chest fly'],
  ['pushdown', 'Single-Arm / Straight-Bar Tricep Pushdown', 'Triceps', 'triceps pushdown|triceps pushdown (cable - straight bar)|tricep pushdown'],
  ['hammer-curl', 'Hammer Curl (DB / Rope / Preacher)', 'Brachialis', 'hammer curl|hammer curl (dumbbell)|hammer curl (cable)'],
  ['leg-ext', 'Seated Leg Extension', 'Quads', 'leg extension|leg extension (machine)'],
  ['sldl', 'Stiff-Legged Deadlift (SLDL)', 'Hamstrings', 'stiff leg deadlift|stiff leg deadlift (barbell)|stiff leg deadlift (dumbbell)|romanian deadlift (barbell)'],
  ['leg-curl', 'Seated Leg Curl', 'Hamstrings', 'seated leg curl (machine)'],
  ['adduction', 'Seated Hip Adduction Machine', 'Adductors', 'hip adduction machine|hip adductor (machine)'],
  ['hip-thrust', 'Hip Thrust (Machine / Barbell)', 'Glutes', 'hip thrust|hip thrust (barbell)|hip thrust (machine)'],
  ['calf', 'Standing / Leg-Press Straight-Knee Calf Raise', 'Calves', 'standing calf raise|standing calf raise (machine)|calf press on leg press'],
  ['crunch', 'Kneeling Cable Crunch / Machine Crunch', 'Abs', 'cable crunch|crunch (machine)|kneeling cable crunch'],
  ['smith-squat', 'Smith Machine Squat (Heel-Elevated)', 'Quads', 'squat (smith machine)|smith machine squat'],
  ['reverse-curl', 'Reverse EZ-Bar / Cable Curl', 'Forearms', 'reverse curl|reverse curl (barbell)|reverse curl (cable)'],
  ['oh-tricep', 'Overhead Cable Tricep Extension', 'Triceps', 'overhead triceps extension|overhead tricep extension|triceps extension (cable)'],
  ['preacher', 'Preacher Curl (Machine / EZ-Bar)', 'Biceps', 'preacher curl|preacher curl (machine)|preacher curl (barbell)'],
  ['bench', 'Barbell Bench Press', 'Chest', 'bench press (barbell)'], ['db-bench', 'Dumbbell Bench Press', 'Chest', 'bench press (dumbbell)'],
  ['squat', 'Barbell Back Squat', 'Quads', 'squat (barbell)'], ['deadlift', 'Deadlift', 'Hamstrings', 'deadlift (barbell)'],
  ['leg-press', 'Leg Press', 'Quads', ''], ['hack', 'Hack Squat', 'Quads', 'hack squat (machine)'], ['bss', 'Bulgarian Split Squat', 'Quads', ''],
  ['pullup', 'Pull-Up', 'Lats', 'pull up|pull up (weighted)'], ['dip', 'Dip', 'Triceps', 'chest dip|triceps dip'], ['rear-delt', 'Rear Delt Fly', 'Rear delts', 'reverse fly (machine)|reverse fly (cable)|reverse fly (dumbbell)'],
  ['curl', 'Bicep Curl', 'Biceps', 'bicep curl (dumbbell)|bicep curl (cable)|bicep curl (barbell)|bicep curl (machine)'], ['incline-curl', 'Incline Dumbbell Curl', 'Biceps', 'incline curl (dumbbell)'],
  ['db-raise', 'Dumbbell Lateral Raise', 'Side delts', 'lateral raise (dumbbell)|lateral raise (machine)'], ['shrug', 'Shrug', 'Traps', 'shrug (dumbbell)|shrug (barbell)'],
  ['seated-calf', 'Seated Calf Raise', 'Calves', 'seated calf raise (machine)|seated calf raise (plate loaded)'], ['leg-raise', 'Hanging Leg Raise', 'Abs', ''], ['lying-curl', 'Lying Leg Curl', 'Hamstrings', 'lying leg curl (machine)'],
  ['abduction', 'Hip Abduction Machine', 'Glutes', 'hip abductor (machine)'], ['wrist-curl', 'Wrist Curl', 'Forearms', 'wrist roller'],
  ['incline-db', 'Incline Dumbbell Press', 'Chest', 'incline bench press (dumbbell)'], ['smith-incline', 'Incline Smith Press', 'Chest', 'incline bench press (smith)'],
  ['smith-bench', 'Smith Machine Bench Press', 'Chest', 'bench press (smith machine)'], ['machine-press', 'Machine Chest Press', 'Chest', 'chest press (machine)'],
  ['cable-fly', 'Cable Fly', 'Chest', 'cable crossover|cable fly crossover'], ['pushup', 'Push-Up', 'Chest', 'push up'],
  ['bb-row', 'Barbell Row', 'Upper back', 'bent over row (barbell)'], ['db-row', 'Dumbbell Row', 'Lats', 'bent over one arm row (dumbbell)'],
  ['tbar-row', 'T-Bar Row', 'Upper back', 't bar row'], ['straight-pulldown', 'Straight-Arm Pulldown', 'Lats', 'straight arm lat pulldown (cable)'],
  ['close-pulldown', 'Close-Grip Lat Pulldown', 'Lats', 'lat pulldown - close grip (cable)|lat pulldown (single arm)'], ['chinup', 'Chin-Up', 'Lats', 'chin up|chin up (weighted)'],
  ['facepull', 'Face Pull', 'Rear delts', 'face pull (cable)'], ['rev-pecdeck', 'Reverse Pec Deck', 'Rear delts', 'reverse pec deck|rear delt fly (machine)'],
  ['ohp', 'Barbell Overhead Press', 'Front delts', 'overhead press (barbell)|strict military press (barbell)'], ['db-shoulder', 'Dumbbell Shoulder Press', 'Front delts', 'shoulder press (dumbbell)|seated overhead press (dumbbell)'],
  ['arnold', 'Arnold Press', 'Front delts', 'arnold press (dumbbell)'], ['front-raise', 'Front Raise', 'Front delts', 'front raise (dumbbell)|front raise (cable)'],
  ['upright-row', 'Upright Row', 'Side delts', 'upright row (cable)|upright row (barbell)'], ['skull', 'Skull Crusher', 'Triceps', 'skullcrusher (barbell)|skullcrusher (dumbbell)'],
  ['cg-bench', 'Close-Grip Bench Press', 'Triceps', 'bench press - close grip (barbell)'], ['rope-pushdown', 'Rope Pushdown', 'Triceps', 'triceps rope pushdown|triceps pushdown (cable - rope)'],
  ['kickback', 'Tricep Kickback', 'Triceps', 'triceps kickback (dumbbell)|triceps kickback (cable)'], ['ez-curl', 'EZ-Bar Curl', 'Biceps', 'ez bar curl|bicep curl (ez bar)'],
  ['cable-curl', 'Cable Curl', 'Biceps', 'cable curl'], ['bayesian', 'Bayesian Cable Curl', 'Biceps', 'bayesian curl'],
  ['spider', 'Spider Curl', 'Biceps', 'spider curl (dumbbell)'], ['goblet', 'Goblet Squat', 'Quads', 'goblet squat (kettlebell)'],
  ['pendulum', 'Pendulum Squat', 'Quads', 'pendulum squat (machine)'], ['belt-squat', 'Belt Squat', 'Quads', 'belt squat (machine)'],
  ['front-squat', 'Front Squat', 'Quads', 'front squat (barbell)'], ['lunge', 'Walking Lunge', 'Quads', 'lunge (dumbbell)|lunge (barbell)'],
  ['stepup', 'Step-Up', 'Glutes', 'step up'], ['goodmorning', 'Good Morning', 'Hamstrings', 'good morning (barbell)'],
  ['sumo', 'Sumo Deadlift', 'Glutes', 'sumo deadlift (barbell)'], ['trapbar', 'Trap Bar Deadlift', 'Quads', 'trap bar deadlift'],
  ['pullthrough', 'Cable Pull-Through', 'Glutes', 'cable pull through'], ['back-ext', 'Back Extension', 'Hamstrings', 'back extension|back extension (machine)'],
  ['db-rdl', 'Dumbbell Romanian Deadlift', 'Hamstrings', 'romanian deadlift (dumbbell)'], ['glute-kick', 'Cable Glute Kickback', 'Glutes', 'glute kickback (machine)|cable kickback'],
  ['donkey-calf', 'Donkey Calf Raise', 'Calves', 'calf press (machine)'], ['decline-crunch', 'Decline Crunch', 'Abs', 'decline crunch|decline crunch (weighted)'],
  ['ab-wheel', 'Ab Wheel Rollout', 'Abs', 'ab wheel'], ['plank', 'Plank', 'Abs', 'plank'],
  ['hammer-rope', 'Rope Hammer Curl', 'Brachialis', 'hammer curl (rope)|cable rope hammer curl'], ['farmer', "Farmer's Carry", 'Forearms', 'farmers walk'],
  ['wrist-ext', 'Wrist Extension', 'Forearms', 'reverse wrist curl'],
].map(([id, name, muscle, aliases, note]) => ({ id, name, muscle, note: note || '', aliases: (aliases ? aliases.split('|') : []).concat(name.toLowerCase()) }));

// Exact copy of the 2027 split. dow: 0 Sunday .. 6 Saturday. Each lift is id, sets, reps, RIR.
const plan = (id, dow, name, lifts) => ({ id, dow, name, ex: lifts.split(' ').map(l => { const [ex, sets, reps, rir] = l.split(','); return { ex, sets: +sets, reps, rir: +rir }; }) });
export const SPLIT = [
  plan('ua', 1, 'Upper A', 'lat-raise,2,6,1 shoulder-press,2,6,1 pulldown,2,5,1 incline-press,2,5,1 upper-row,2,5,1 lat-row,2,5,1 pec-deck,2,5,1 pushdown,2,5,1 hammer-curl,2,5,1'),
  plan('la', 2, 'Lower A', 'leg-ext,2,5-9,1 sldl,2,5-9,1 leg-curl,2,5-9,1 adduction,2,5-9,1 hip-thrust,2,5-9,1 calf,4,5-9,1 crunch,2,8,1 smith-squat,2,6,1'),
  plan('ub', 4, 'Upper B', 'pulldown,2,5-9,1 upper-row,2,5-9,1 lat-raise,4,5-9,1 incline-press,2,5-9,1 lat-row,2,5-9,1 pec-deck,2,5-9,1 pushdown,2,5-9,1 reverse-curl,2,5-9,1'),
  plan('lb', 5, 'Lower B', 'adduction,2,5-9,1 leg-ext,3,5-9,1 sldl,2,5-9,1 smith-squat,2,8,1 leg-curl,3,5-9,1 hip-thrust,2,5-9,1 calf,4,5-9,1 crunch,3,8,1'),
  plan('uc', 6, 'Upper C', 'incline-press,2,5-9,1 lat-raise,3,5-9,1 pulldown,2,5-9,1 shoulder-press,2,5-9,1 upper-row,2,5-9,1 lat-row,2,5-9,1 oh-tricep,2,5-9,1 preacher,2,5-9,1'),
];

// Days ticked in the calendar screenshot, so the heatmap starts with real history.
// A Strong import replaces them with the full workouts.
export const TICKED = ['2026-11-02', '2026-11-03', '2026-11-05', '2026-11-07', '2026-11-09', '2026-11-10', '2026-11-12', '2026-11-14', '2026-11-16', '2026-11-17', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-25', '2026-11-27', '2026-11-28', '2026-11-30', '2026-12-05', '2026-12-06', '2026-12-08', '2026-12-10', '2026-12-22'];

// name | kcal | protein | carbs | fat | fiber | sugar | sodium mg | serving g | serving name. Typical values per 100 g.
export const FOODS = `Chicken breast, cooked|165|31|0|3.6|0|0|74|120|breast
Chicken thigh, cooked|209|26|0|10.9|0|0|88|85|thigh
Chicken breast, raw|120|22.5|0|2.6|0|0|45|170|breast
Rotisserie chicken|190|25|0|10|0|0|330|100|portion
Turkey breast, cooked|147|30|0|2.1|0|0|99|100|portion
Ground turkey 93%, cooked|213|27|0|11.6|0|0|90|113|patty
Ground beef 90%, cooked|217|26|0|12|0|0|68|113|patty
Ground beef 80%, cooked|254|25|0|17|0|0|75|113|patty
Ribeye steak, cooked|271|25|0|19|0|0|56|225|steak
Sirloin steak, cooked|206|29|0|9|0|0|58|200|steak
Pork chop, cooked|231|26|0|14|0|0|62|145|chop
Bacon, cooked|541|37|1.4|42|0|0|1717|8|slice
Ham, sliced|145|21|1.5|6|0|0|1200|28|slice
Salmon, cooked|206|22|0|12|0|0|61|150|fillet
Tuna, canned in water|116|26|0|0.8|0|0|247|142|can
Cod, cooked|105|23|0|0.9|0|0|78|150|fillet
Shrimp, cooked|99|24|0.2|0.3|0|0|111|85|portion
Tilapia, cooked|128|26|0|2.7|0|0|56|110|fillet
Egg, whole|143|12.6|0.7|9.5|0|0.4|142|50|large egg
Egg white|52|11|0.7|0.2|0|0.7|166|33|white
Tofu, firm|144|17|3|9|2.3|0.6|14|85|portion
Tempeh|192|20|7.6|10.8|0|0|9|85|portion
Greek yogurt, nonfat|59|10.2|3.6|0.4|0|3.2|36|170|cup
Greek yogurt, whole|97|9|4|5|0|4|35|170|cup
Cottage cheese, low fat|82|11|4.3|2.3|0|4|330|113|half cup
Milk, whole|61|3.2|4.8|3.3|0|5|43|244|cup
Milk, 2%|50|3.3|4.8|2|0|5|47|244|cup
Milk, skim|34|3.4|5|0.1|0|5|42|245|cup
Almond milk, unsweetened|15|0.6|0.6|1.2|0.2|0|70|240|cup
Oat milk|48|1.2|6.6|2|0.8|3|42|240|cup
Cheddar cheese|403|25|1.3|33|0|0.5|621|28|slice
Mozzarella|280|28|3|17|0|1|627|28|portion
Parmesan|431|38|4|29|0|0.9|1529|5|tbsp
Feta|264|14|4|21|0|4|917|28|portion
Cream cheese|342|6|4|34|0|3|321|29|2 tbsp
Whey protein powder|400|78|8|6|1|5|400|31|scoop
Butter|717|0.9|0.1|81|0|0.1|11|14|tbsp
Olive oil|884|0|0|100|0|0|2|13.5|tbsp
Vegetable oil|884|0|0|100|0|0|0|13.6|tbsp
Mayonnaise|680|1|0.6|75|0|0.6|635|14|tbsp
White rice, cooked|130|2.7|28|0.3|0.4|0|1|158|cup
Brown rice, cooked|123|2.7|26|1|1.6|0.2|4|195|cup
Jasmine rice, dry|360|7|79|0.6|1|0|5|45|quarter cup
Pasta, cooked|158|5.8|31|0.9|1.8|0.6|1|140|cup
Pasta, dry|371|13|75|1.5|3.2|2.7|6|56|serving
Quinoa, cooked|120|4.4|21|1.9|2.8|0.9|7|185|cup
Oats, dry|379|13|68|6.5|10|1|6|40|half cup
Potato, baked|93|2.5|21|0.1|2.2|1.2|10|173|medium
Sweet potato, baked|90|2|21|0.2|3.3|6.5|36|150|medium
French fries|312|3.4|41|15|3.8|0.3|210|117|medium
Hash browns|265|3|35|13|3.2|1.5|342|75|patty
White bread|266|9|49|3.3|2.7|5.7|490|28|slice
Whole wheat bread|247|13|41|3.4|7|6|450|32|slice
Sourdough bread|272|11|52|2.4|2.2|4.6|600|50|slice
Bagel|264|11|52|1.4|2.2|6|440|105|bagel
English muffin|227|9|44|1.7|3.5|3.5|425|57|muffin
Flour tortilla|312|8|52|8|3|3.7|740|49|8 inch
Corn tortilla|218|5.7|45|2.9|6.3|0.9|45|26|tortilla
Naan|310|9.600|50|8|2.200|3.500|465|90|piece
Pita|275|9|56|1.2|2.2|1.3|536|60|pita
Cereal, corn flakes|357|7.5|84|0.4|3.3|10|729|30|cup
Granola|471|10|64|20|7|24|150|55|half cup
Pancake|227|6.4|28|10|1|5|439|40|pancake
Black beans, cooked|132|8.9|24|0.5|8.7|0.3|1|86|half cup
Chickpeas, cooked|164|8.9|27|2.6|7.6|4.8|7|82|half cup
Lentils, cooked|116|9|20|0.4|7.9|1.8|2|99|half cup
Kidney beans, cooked|127|8.7|23|0.5|6.4|0.3|1|88|half cup
Edamame|121|12|9|5|5|2.2|6|78|half cup
Hummus|237|7.8|15|18|5.5|0.6|426|30|2 tbsp
Peanut butter|588|25|20|50|6|9|429|32|2 tbsp
Almond butter|614|21|19|56|10|4.4|7|32|2 tbsp
Almonds|579|21|22|50|12.5|4.4|1|28|handful
Peanuts, roasted|585|24|21|50|8|4.9|320|28|handful
Cashews|553|18|30|44|3.3|5.9|12|28|handful
Walnuts|654|15|14|65|6.7|2.6|2|28|handful
Chia seeds|486|17|42|31|34|0|16|12|tbsp
Banana|89|1.1|23|0.3|2.6|12|1|118|medium
Apple|52|0.3|14|0.2|2.4|10|1|182|medium
Orange|47|0.9|12|0.1|2.4|9.4|0|131|medium
Strawberries|32|0.7|7.7|0.3|2|4.9|1|144|cup
Blueberries|57|0.7|14.5|0.3|2.4|10|1|148|cup
Grapes|69|0.7|18|0.2|0.9|15.5|2|151|cup
Mango|60|0.8|15|0.4|1.6|13.7|1|165|cup
Pineapple|50|0.5|13|0.1|1.4|9.9|1|165|cup
Watermelon|30|0.6|7.6|0.2|0.4|6.2|1|152|cup
Raspberries|52|1.2|12|0.7|6.5|4.4|1|123|cup
Kiwi|61|1.1|15|0.5|3|9|3|69|kiwi
Dates, medjool|277|1.8|75|0.2|6.7|66|1|24|date
Avocado|160|2|8.5|14.7|6.7|0.7|7|100|half
Broccoli, cooked|35|2.4|7.2|0.4|3.3|1.4|41|156|cup
Spinach, raw|23|2.9|3.6|0.4|2.2|0.4|79|30|cup
Green beans, cooked|35|1.9|7.9|0.3|3.2|3.6|1|125|cup
Asparagus, cooked|22|2.4|4.1|0.2|2|1.3|14|90|half cup
Carrots, raw|41|0.9|9.6|0.2|2.8|4.7|69|61|medium
Bell pepper|31|1|6|0.3|2.1|4.2|4|119|medium
Tomato|18|0.9|3.9|0.2|1.2|2.6|5|123|medium
Cucumber|15|0.7|3.6|0.1|0.5|1.7|2|104|cup
Onion|40|1.1|9.3|0.1|1.7|4.2|4|110|medium
Mushrooms|22|3.1|3.3|0.3|1|2|5|70|cup
Zucchini, cooked|15|1.1|2.7|0.4|1|1.7|3|180|cup
Corn, cooked|96|3.4|21|1.5|2.4|4.5|1|90|ear
Peas, cooked|84|5.4|16|0.2|5.5|5.9|3|80|half cup
Lettuce, romaine|17|1.2|3.3|0.3|2.1|1.2|8|47|cup
Kale, raw|35|2.9|4.4|1.5|4.1|0.8|53|21|cup
Cauliflower, cooked|23|1.8|4.1|0.5|2.3|2.1|15|124|cup
Ketchup|101|1|27|0.1|0.3|21|907|17|tbsp
Mustard|60|3.7|5.8|3.3|4|0.9|1104|5|tsp
Soy sauce|53|8|4.9|0.6|0.8|0.4|5493|16|tbsp
Salsa|29|1.5|6.7|0.2|1.9|4|430|32|2 tbsp
Marinara sauce|50|1.4|8|1.5|1.8|5.5|420|125|half cup
Ranch dressing|430|1.3|5.9|45|0|4.7|900|30|2 tbsp
BBQ sauce|172|0.8|41|0.6|0.9|33|1027|35|2 tbsp
Honey|304|0.3|82|0|0.2|82|4|21|tbsp
Maple syrup|260|0|67|0.1|0|60|12|20|tbsp
Sugar|387|0|100|0|0|100|1|4|tsp
Jam|278|0.4|69|0.1|1.1|49|32|20|tbsp
Dark chocolate|598|7.8|46|43|11|24|20|28|piece
Milk chocolate|535|7.7|59|30|3.4|52|79|28|piece
Ice cream, vanilla|207|3.5|24|11|0.7|21|80|66|half cup
Potato chips|536|7|53|35|4.8|0.4|525|28|bag
Popcorn, air popped|387|13|78|4.5|14.5|0.9|8|8|cup
Pretzels|380|10|80|2.6|3|2.8|1240|28|handful
Protein bar|350|33|37|12|10|4|330|60|bar
Rice cake|387|8|82|2.8|4.2|0|326|9|cake
Cheese pizza|266|11|33|10|2.3|3.6|598|107|slice
Cheeseburger|263|13|26|12|1.5|6|600|119|burger
Beef jerky|410|33|11|26|1.8|9|2081|28|portion
Orange juice|45|0.7|10.4|0.2|0.2|8.4|1|248|cup
Cola|42|0|10.6|0|0|10.6|4|355|can
Beer|43|0.5|3.6|0|0|0|4|355|can
Red wine|85|0.1|2.6|0|0|0.6|4|147|glass
Coffee, black|1|0.1|0|0|0|0|2|240|cup
Sports drink|26|0|6.5|0|0|5.500|41|355|bottle
Chicken sausage, cooked|170|18|3|9.5|0|1.5|750|85|link
Turkey sausage, cooked|196|24|1|10.4|0|0.5|665|57|patty
Pork breakfast sausage, cooked|325|18.5|1.4|27|0|1|814|56|2 links
Steak, lean, cooked|190|30|0|7|0|0|60|170|steak
Turkey bacon, cooked|226|30|3|10.5|0|2|1500|15|slice
Baby potatoes, roasted|110|2.2|20|2.5|2|1|160|170|portion
Rice cakes, plain|387|8|82|2.8|4.2|0.9|326|9|cake
Protein shake, ready to drink|46|9|1.2|0.8|0.6|0.3|75|330|bottle
Casein protein powder|365|73|10|3|1|4|500|33|scoop
Cream of rice, dry|364|6|82|0.5|0.5|0|2|45|quarter cup
Peach|39|0.9|9.5|0.3|1.5|8.4|0|150|medium
Cantaloupe|34|0.8|8.2|0.2|0.9|7.9|16|160|cup
Cherries|63|1.1|16|0.2|2.1|12.8|0|138|cup
Pear|57|0.4|15|0.1|3.1|9.8|1|178|medium
Blackberries|43|1.4|9.6|0.5|5.3|4.9|1|144|cup
Hot sauce|12|0.5|1.8|0.4|0.3|1.3|2640|5|tsp
Tzatziki|85|3.5|4|6|0.2|3|330|30|2 tbsp
Skyr, plain|63|11|4|0.2|0|4|45|170|cup
Skirt steak, cooked|268|26|0|17.5|0|0|75|113|4 oz
Beef chuck, stewed|240|30|0|13|0|0|60|113|4 oz
Beef patty, cooked|240|24|0|16|0|0|75|113|patty
Lamb rib chop, cooked|361|22|0|30|0|0|76|45|chop
Chicken wings, cooked|290|27|0|19.5|0|0|82|34|wing
Chicken drumstick, cooked|172|28|0|6|0|0|95|60|drumstick
Bok choy, cooked|12|1.6|1.8|0.2|1|0.8|34|170|cup
Broccolini, cooked|35|3.5|5|0.5|2.5|1.5|30|85|3 oz
Butternut squash, cooked|40|0.9|10.5|0.1|3.2|2|4|205|cup
Plantain, cooked|116|0.8|31|0.2|2.3|14|5|139|half
Sauerkraut|19|0.9|4.3|0.1|2.9|1.8|661|70|half cup
Cilantro, fresh|23|2.1|3.7|0.5|2.8|0.9|46|10|handful
Parsley, fresh|36|3|6.3|0.8|3.3|0.9|56|10|handful
Lime juice|25|0.4|8.4|0.1|0.4|1.7|2|15|tbsp
Lemon juice|22|0.4|6.9|0.2|0.3|2.5|1|15|tbsp
Garlic|149|6.4|33|0.5|2.1|1|17|3|clove
Ghee|876|0.3|0|99.5|0|0|2|14|tbsp
Beef tallow|902|0|0|100|0|0|0|13|tbsp
Avocado oil|884|0|0|100|0|0|0|14|tbsp
Coconut milk, canned|197|2|2.8|21|0|2|13|60|quarter cup
Applesauce, unsweetened|42|0.2|11.3|0.1|1.1|9.4|2|244|cup
Egg yolk|322|15.9|3.6|26.5|0|0.6|48|17|yolk
Bone broth|17|3.8|0.2|0.1|0|0|150|240|cup
Coconut water|19|0.3|4.4|0.1|0|3.8|30|330|carton
Beef stick|290|32|0|18|0|0|1300|28|stick
Sweet potato chips|532|3|56|34|9|9|300|28|handful
Avocado oil chips|536|7|57|32|4|1|450|28|handful
Caesar dressing|542|2.2|3.3|58|0.5|2.8|1209|15|tbsp
Cold brew, black|2|0.2|0|0|0|0|5|240|cup
Matcha powder|324|30|39|5|38|0|6|2|tsp
Sparkling water, flavored|2|0|0.4|0|0|0.2|0|355|can`.split('\n').map((l, i) => {
  const [name, k, p, c, f, fi, su, na, g, label] = l.split('|');
  return { id: 'b' + i, name, brand: '', per: { k: +k, p: +p, c: +c, f: +f, fi: +fi, su: +su, na: +na }, serv: { g: +g, label }, src: 'basic' };
});

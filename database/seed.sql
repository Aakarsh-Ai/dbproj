USE nutritrack_db;

INSERT INTO subscription_plans (plan_name, price, duration_days, description) VALUES
('Free', 0, 30, 'Starter tracking with profile setup, daily calories, and up to 5 food logs per day.'),
('Basic', 199, 30, 'Guided nutrition with 30 daily food logs, medical history, and personalized diet recommendations.'),
('Premium', 499, 30, 'Complete health panel with unlimited-style logging, macro insights, water tracking, and advanced guidance.')
ON DUPLICATE KEY UPDATE price = VALUES(price), description = VALUES(description);

INSERT INTO foods (food_name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g) VALUES
('Apple', 52, 0.3, 14, 0.2),
('Rice', 130, 2.7, 28, 0.3),
('Milk', 42, 3.4, 5, 1),
('Egg', 155, 13, 1.1, 11),
('Chicken', 239, 27, 0, 14),
('Banana', 89, 1.1, 23, 0.3),
('Oats', 389, 16.9, 66.3, 6.9),
('Paneer', 265, 18.3, 1.2, 20.8)
ON DUPLICATE KEY UPDATE calories_per_100g = VALUES(calories_per_100g);

INSERT INTO users (full_name, email, password_hash) VALUES
('Demo User', 'demo@nutritrack.local', 'demo123')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

SET @demo_user_id = (SELECT user_id FROM users WHERE email = 'demo@nutritrack.local');
SET @premium_plan_id = (SELECT plan_id FROM subscription_plans WHERE plan_name = 'Premium');

INSERT INTO user_profiles (user_id, age, gender, height_cm, weight_kg, activity_level, goal, daily_calorie_target)
VALUES (@demo_user_id, 22, 'Other', 170, 65, 'Moderate', 'Maintain', 2000)
ON DUPLICATE KEY UPDATE age = VALUES(age), daily_calorie_target = VALUES(daily_calorie_target);

INSERT INTO subscriptions (user_id, plan_id, start_date, end_date, payment_status, auto_renew)
SELECT @demo_user_id, @premium_plan_id, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY), 'Active', TRUE
WHERE NOT EXISTS (SELECT 1 FROM subscriptions WHERE user_id = @demo_user_id);

SET @subscription_id = (SELECT subscription_id FROM subscriptions WHERE user_id = @demo_user_id ORDER BY subscription_id DESC LIMIT 1);

INSERT INTO payments (subscription_id, amount, payment_method, payment_status)
SELECT @subscription_id, 499, 'Demo Payment', 'Success'
WHERE @subscription_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM payments WHERE subscription_id = @subscription_id);

INSERT INTO nutrition_recommendations (user_id, recommended_calories, protein_g, carbs_g, fat_g)
SELECT @demo_user_id, 2000, 75, 250, 60
WHERE NOT EXISTS (SELECT 1 FROM nutrition_recommendations WHERE user_id = @demo_user_id);

SET @recommendation_id = (SELECT recommendation_id FROM nutrition_recommendations WHERE user_id = @demo_user_id ORDER BY recommendation_id DESC LIMIT 1);

INSERT INTO recommendation_notes (recommendation_id, note_text)
SELECT @recommendation_id, 'Keep meals balanced with lean protein, vegetables, and complex carbohydrates.'
WHERE @recommendation_id IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM recommendation_notes WHERE recommendation_id = @recommendation_id);

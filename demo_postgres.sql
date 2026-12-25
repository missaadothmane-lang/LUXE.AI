-- 1. Les 21 tables métier
SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY 1;

-- 2. Clés étrangères
SELECT conrelid::regclass AS source, pg_get_constraintdef(oid) AS relation FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace ORDER BY 1;

-- 3. Catalogue par catégorie
SELECT c.name, count(p.id) AS articles, sum(p.stock) AS stock FROM categories c LEFT JOIN products p ON p.category=c.name GROUP BY c.id ORDER BY articles DESC;

-- 4. Commandes, paiements et totaux, sans données personnelles
SELECT o.id,o.status,m.method,m.status AS paiement,sum(i.quantity*i.price) AS articles,o.shipping_fee,o.total_price FROM orders o JOIN payments m ON m.order_id=o.id JOIN order_items i ON i.order_id=o.id GROUP BY o.id,m.id ORDER BY o.id LIMIT 10;

-- 5. Ventes de démonstration par mois hors commandes annulées et en attente
SELECT to_char(o.created_at,'YYYY-MM') AS mois,count(*) AS commandes,sum(m.amount) AS total FROM payments m JOIN orders o ON o.id=m.order_id WHERE m.method='demo' AND m.status='paid' GROUP BY 1 ORDER BY 1;

-- 6. Produits évalués
SELECT p.name,count(*) AS avis, round(avg(r.rating),2) AS moyenne FROM reviews r JOIN products p ON p.id=r.product_id WHERE r.status='APPROVED' GROUP BY p.id ORDER BY avis DESC,p.id LIMIT 10;

-- 7. Vérification des montants, résultat attendu zéro
SELECT count(*) AS anomalies FROM (SELECT o.id FROM orders o JOIN order_items i ON i.order_id=o.id GROUP BY o.id HAVING abs(o.total_price-sum(i.quantity*i.price)-o.shipping_fee)>0.005) a;

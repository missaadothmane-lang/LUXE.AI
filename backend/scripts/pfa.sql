ALTER TABLE products ADD CONSTRAINT fk_category FOREIGN KEY(category) REFERENCES categories(name) ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE products ADD CHECK(stock>=0 AND price>=0);
ALTER TABLE order_items ADD CHECK(quantity>0 AND price>=0);
ALTER TABLE cart_items ADD CHECK(quantity>0);
ALTER TABLE reviews ADD CHECK(rating BETWEEN 1 AND 5);
CREATE INDEX order_items_by_order ON order_items(order_id);
CREATE INDEX order_items_by_product ON order_items(product_id);
CREATE INDEX cart_by_user ON cart_items(user_id);
CREATE INDEX orders_timeline ON orders(created_at,status);
CREATE INDEX published_reviews ON reviews(product_id,status);
CREATE TABLE payments(
 id serial PRIMARY KEY, order_id integer UNIQUE NOT NULL REFERENCES orders ON DELETE CASCADE,
 amount numeric(14,2) NOT NULL CHECK(amount>=0), status text NOT NULL CHECK(status IN ('pending','paid','cancelled','refunded')),
 method text NOT NULL DEFAULT 'manual', updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE wishlist(
 user_id integer REFERENCES users ON DELETE CASCADE, product_id integer REFERENCES products ON DELETE CASCADE,
 created_at timestamptz DEFAULT now(), PRIMARY KEY(user_id,product_id));
CREATE TABLE product_images(
 id serial PRIMARY KEY,product_id integer NOT NULL REFERENCES products ON DELETE CASCADE,
 url text NOT NULL,position integer NOT NULL DEFAULT 0 CHECK(position>=0), UNIQUE(product_id,position));
CREATE TABLE product_variants(
 id serial PRIMARY KEY,product_id integer NOT NULL REFERENCES products ON DELETE CASCADE,
 sku text UNIQUE NOT NULL,size text NOT NULL,color text NOT NULL,UNIQUE(product_id,size,color));
CREATE TABLE addresses(
 id serial PRIMARY KEY,user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 address text NOT NULL,city text NOT NULL, UNIQUE(user_id,address,city));
CREATE TABLE style_profiles(
 user_id integer PRIMARY KEY REFERENCES users ON DELETE CASCADE, profile jsonb NOT NULL,
 updated_at timestamptz DEFAULT now());
CREATE TABLE ai_recommendations(
 id serial PRIMARY KEY,user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 product_id integer NOT NULL REFERENCES products ON DELETE CASCADE,source text NOT NULL,created_at timestamptz DEFAULT now());
CREATE INDEX recommended_by_user ON ai_recommendations(user_id,created_at);
CREATE TABLE conversations(
 id serial PRIMARY KEY,user_id integer NOT NULL REFERENCES users ON DELETE CASCADE,
 question text NOT NULL,answer text NOT NULL,created_at timestamptz DEFAULT now());
CREATE INDEX chat_by_user ON conversations(user_id,created_at);
CREATE TABLE coupons(
 code text PRIMARY KEY,discount_percent numeric(5,2) NOT NULL CHECK(discount_percent>0 AND discount_percent<=100),
 expires_at timestamptz NOT NULL,active boolean NOT NULL DEFAULT false);
CREATE TABLE audit_logs(
 id serial PRIMARY KEY,entity text NOT NULL,entity_id integer NOT NULL,action text NOT NULL,
 created_at timestamptz DEFAULT now());
CREATE INDEX audit_by_record ON audit_logs(entity,entity_id);
-- Internal tracking only. No calls to a payment provider.
CREATE FUNCTION track_order() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO payments(order_id,amount,status)
 VALUES(NEW.id,coalesce(NEW.total_price,NEW.total,0),
 CASE NEW.status::text WHEN 'PENDING' THEN 'pending' WHEN 'CANCELLED' THEN 'cancelled' ELSE 'paid' END)
 ON CONFLICT(order_id) DO UPDATE SET amount=excluded.amount,status=excluded.status,updated_at=now();
 IF NEW.user_id IS NOT NULL AND coalesce(NEW.address,'')<>'' AND coalesce(NEW.city,'')<>'' THEN
 INSERT INTO addresses(user_id,address,city) VALUES(NEW.user_id,NEW.address,NEW.city) ON CONFLICT DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER order_tracking AFTER INSERT OR UPDATE OF status,total_price,total ON orders FOR EACH ROW EXECUTE FUNCTION track_order();
CREATE FUNCTION track_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO audit_logs(entity,entity_id,action) VALUES(TG_TABLE_NAME,coalesce(NEW.id,OLD.id),TG_OP);
 RETURN NULL;
END $$;
CREATE TRIGGER audit_order AFTER INSERT OR UPDATE OR DELETE ON orders FOR EACH ROW EXECUTE FUNCTION track_change();
CREATE TRIGGER audit_product AFTER INSERT OR UPDATE OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION track_change();
CREATE FUNCTION sync_image() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO product_images(product_id,url) VALUES(NEW.id,NEW.image)
 ON CONFLICT(product_id,position) DO UPDATE SET url=excluded.url;
 RETURN NEW;
END $$;
CREATE TRIGGER main_image AFTER INSERT OR UPDATE OF image ON products FOR EACH ROW EXECUTE FUNCTION sync_image();
UPDATE orders SET status=status;
UPDATE products SET image=image;

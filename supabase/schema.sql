-- ============================================================
-- NGO Platform — Donations + CSR + Merch Store
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. PROFILES (extends auth.users)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null check (role in ('donor', 'admin')) default 'donor',
  phone text,
  pan_number text, -- optional, needed for 80G receipts above certain amounts
  created_at timestamptz default now()
);

create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Unnamed'),
    coalesce(new.raw_user_meta_data->>'role', 'donor')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. DONATIONS
create table donations (
  id uuid default gen_random_uuid() primary key,
  donor_id uuid references profiles(id), -- nullable: guest donations allowed
  donor_name text not null,
  donor_email text not null,
  donor_pan text,
  amount numeric(10,2) not null,
  frequency text not null check (frequency in ('one_time', 'monthly')) default 'one_time',
  status text not null check (status in ('pending', 'completed', 'failed')) default 'pending',
  razorpay_payment_id text,
  razorpay_order_id text,
  receipt_number text unique, -- e.g. NGO/80G/2026/0001
  receipt_url text, -- link to generated PDF in Supabase Storage
  created_at timestamptz default now()
);


-- 3. CSR INQUIRIES
create table csr_inquiries (
  id uuid default gen_random_uuid() primary key,
  company_name text not null,
  contact_name text not null,
  contact_email text not null,
  contact_phone text,
  budget_range text,
  message text,
  status text not null check (status in ('new', 'contacted', 'in_discussion', 'closed')) default 'new',
  created_at timestamptz default now()
);


-- 4. PRODUCTS (merch)
create table products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  price numeric(10,2) not null,
  image_url text,
  category text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 5. PRODUCT VARIANTS (size/color with individual stock)
create table product_variants (
  id uuid default gen_random_uuid() primary key,
  product_id uuid references products(id) on delete cascade not null,
  variant_label text not null, -- e.g. "M", "L", "Blue - XL"
  stock int not null default 0
);


-- 6. ORDERS
create table orders (
  id uuid default gen_random_uuid() primary key,
  buyer_id uuid references profiles(id), -- nullable: guest checkout allowed
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text,
  shipping_address text not null,
  subtotal numeric(10,2) not null,
  add_on_donation numeric(10,2) default 0,
  total numeric(10,2) not null,
  status text not null check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled')) default 'pending',
  razorpay_payment_id text,
  razorpay_order_id text,
  created_at timestamptz default now()
);

-- 7. ORDER ITEMS
create table order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade not null,
  product_id uuid references products(id) not null,
  variant_id uuid references product_variants(id),
  product_name text not null, -- snapshot at time of purchase
  variant_label text,
  price numeric(10,2) not null, -- snapshot at time of purchase
  quantity int not null
);


-- 8. IMPACT / CONTENT (for homepage stats + gallery, editable by admin)
create table impact_stats (
  id uuid default gen_random_uuid() primary key,
  label text not null, -- e.g. "Students Supported"
  value text not null, -- e.g. "500+"
  display_order int default 0
);

create table gallery_items (
  id uuid default gen_random_uuid() primary key,
  image_url text not null,
  caption text,
  display_order int default 0
);


-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table profiles enable row level security;
alter table donations enable row level security;
alter table csr_inquiries enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table impact_stats enable row level security;
alter table gallery_items enable row level security;

-- Profiles
create policy "Users view own profile" on profiles for select using (auth.uid() = id);
create policy "Admins view all profiles" on profiles for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "Users update own profile" on profiles for update using (auth.uid() = id);

-- Donations: donors see their own; anyone can insert (guest donations); admin sees all
create policy "Donors view own donations" on donations for select using (auth.uid() = donor_id);
create policy "Admins view all donations" on donations for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "Anyone can create a donation" on donations for insert with check (true);
create policy "Admins manage donations" on donations for update using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- CSR inquiries: anyone can submit; only admin can view/manage
create policy "Anyone can submit CSR inquiry" on csr_inquiries for insert with check (true);
create policy "Admins manage CSR inquiries" on csr_inquiries for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- Products: public read; admin write
create policy "Anyone can view active products" on products for select using (is_active = true);
create policy "Admins manage products" on products for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "Anyone can view variants" on product_variants for select using (true);
create policy "Admins manage variants" on product_variants for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- Orders: buyers see their own; anyone can create (guest checkout); admin sees all
create policy "Buyers view own orders" on orders for select using (auth.uid() = buyer_id);
create policy "Admins view all orders" on orders for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "Anyone can create an order" on orders for insert with check (true);
create policy "Admins manage orders" on orders for update using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

create policy "Anyone can create order items" on order_items for insert with check (true);
create policy "View order items via order ownership" on order_items for select using (
  exists (
    select 1 from orders o where o.id = order_id
    and (o.buyer_id = auth.uid() or exists (
      select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'
    ))
  )
);

-- Impact stats + gallery: public read; admin write
create policy "Anyone can view impact stats" on impact_stats for select using (true);
create policy "Admins manage impact stats" on impact_stats for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "Anyone can view gallery" on gallery_items for select using (true);
create policy "Admins manage gallery" on gallery_items for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

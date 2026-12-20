-- Unclaimed Chennai listings, checked against their public pages on 20 Dec 2026.
-- Needs migration 20261220100000_unclaimed_listings.sql first. Safe to run twice (skips existing slugs).
-- Only public business details: name, categories, area, the starting price shown on the source page,
-- and a link to that page. No photos, no phone numbers.
-- Each listing gets a placeholder owner <slug>@unclaimed.invalid that can never sign in.
-- To remove every listing that hasn't been claimed:
--   delete from auth.users where email like '%@unclaimed.invalid';

begin;

create temporary table listing_seed (
  slug text, name text, bio text, price integer, url text, source text, cats text[]
) on commit drop;

insert into listing_seed (slug, name, bio, price, url, source, cats) values
  ('signatures-by-sriram-raghu', 'Signatures by Sriram Raghu', 'Documentary wedding photographer and filmmaker, shooting weddings and events since 2008., Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/signaturesbysriramraghu/', 'Instagram', array['photographers']),
  ('aliens-photography', 'Aliens Photography', 'Wedding photographers, Abhiramapuram, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '65000'::integer, 'https://www.weddingwire.in/wedding-photographers/aliens-photography--e240569', 'WeddingWire', array['photographers']),
  ('cherry-tomatoes-studio', 'Cherry Tomatoes Studio', 'Wedding photographers, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '100000'::integer, 'https://www.weddingwire.in/wedding-photographers/cherry-tomatoes-studio--e294372', 'WeddingWire', array['photographers']),
  ('love-struck-studios-by-sriram', 'Love Struck Studios By Sriram', 'Wedding photographers, Anna Nagar West, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '65000'::integer, 'https://www.weddingwire.in/wedding-photographers/love-struck-studios-by-sriram--e350641', 'WeddingWire', array['photographers']),
  ('f3-0-studios', 'F3.0 Studios', 'Wedding photographers, Mandaveli, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '75000'::integer, 'https://www.weddingwire.in/wedding-photographers/f3-0-studios--e58283', 'WeddingWire', array['photographers']),
  ('jefmoments-photography', 'Jefmoments Photography', 'Wedding photographers, Virugambakkam, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '71000'::integer, 'https://www.weddingwire.in/wedding-photographers/jefmoments-photography--e187579', 'WeddingWire', array['photographers']),
  ('kadhaigal', 'Kadhaigal', 'Wedding photographers, Perungudi, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '120000'::integer, 'https://www.weddingwire.in/wedding-photographers/kadhaigal--e466256', 'WeddingWire', array['photographers']),
  ('make-up-nithyasri', 'Make Up Nithyasri', 'Bridal makeup artist, Anna Nagar East, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '30000'::integer, 'https://www.weddingwire.in/bridal-makeup/make-up-nithyasri--e58224', 'WeddingWire', array['makeup-artists']),
  ('glimmer-and-gloss', 'Glimmer & Gloss', 'Bridal makeup artist, Shenoy Nagar, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '30000'::integer, 'https://www.weddingwire.in/bridal-makeup/glimmer-&-gloss--e185437', 'WeddingWire', array['makeup-artists']),
  ('purple-parrot-makeup', 'Purple Parrot Makeup', 'Bridal makeup artist, T. Nagar, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '30000'::integer, 'https://www.weddingwire.in/bridal-makeup/purple-parrot-makeup--e62505', 'WeddingWire', array['makeup-artists']),
  ('sakthi-bridal-makeover-studio', 'Sakthi Bridal Makeover Studio', 'Bridal makeup studio, Triplicane, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '15000'::integer, 'https://www.weddingwire.in/bridal-makeup/sakthi-bridal-makeover-studio--e51354', 'WeddingWire', array['makeup-artists']),
  ('niruchitra', 'Niruchitra', 'Freelance bridal makeup artist, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', null::integer, 'https://www.weddingwire.in/bridal-makeup/niruchitra--e73416', 'WeddingWire', array['makeup-artists']),
  ('bridal-hair-stylist-gopi', 'Bridal Hair Stylist Gopi', 'Bridal hair and makeup, Vadapalani, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '45000'::integer, 'https://www.weddingwire.in/bridal-makeup/bridal-hair-stylist-gopi--e59643', 'WeddingWire', array['hair-stylists', 'makeup-artists']),
  ('vyshali-sundaram-hairstylist', 'Vyshali Sundaram Hairstylist', 'Hair and party makeup for brides, family and friends, Velachery, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '4500'::integer, 'https://www.weddingwire.in/bridal-makeup-artists/vyshali-sundaram-hairstylist-velachery--e310671', 'WeddingWire', array['hair-stylists', 'makeup-artists']),
  ('aditis-henna', 'Aditis Henna', 'Bridal mehndi artist, Anna Salai, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '2800'::integer, 'https://www.weddingwire.in/mehndi-artists/aditis-henna--e439596', 'WeddingWire', array['mehndi-artists']),
  ('sanskara-mehendhi-arts', 'Sanskara Mehendhi Arts', 'Bridal and family mehndi, Chennai. Listed from their public WeddingBazaar page; HireForIt has not verified these details.', null::integer, 'https://www.weddingbazaar.com/mehndi-artists/chennai/sanskara-mehendhi-arts', 'WeddingBazaar', array['mehndi-artists']),
  ('priya-mehandi-arts', 'Priya Mehandi Arts', 'Bridal and family mehndi, Chennai. Listed from their public WeddingBazaar page; HireForIt has not verified these details.', null::integer, 'https://www.weddingbazaar.com/mehndi-artists/chennai/priya-mehandi-arts', 'WeddingBazaar', array['mehndi-artists']),
  ('passion-about-nails', 'Passion About Nails', 'Nail art studio, Medavakkam, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', null::integer, 'https://www.weddingwire.in/bridal-makeup-artists/passion-about-nails-medavakkam--e61381', 'WeddingWire', array['nail-artists']),
  ('epic-image-consultants', 'Epic Image Consultants', 'Image consultant and personal stylist (Rashmi Bothra). Based in Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/epicimageconsultants/', 'Instagram', array['personal-stylists']),
  ('chetnaa-modii-styling', 'Chetnaa Modii Styling', 'Personal branding and wardrobe styling, Nungambakkam, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/chetnaa.modi/', 'Instagram', array['personal-stylists']),
  ('preenithi-executive-edge', 'Preenithi Executive Edge', 'Image consulting and personal styling (Preethika Soundarajan). Based in Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/preenithiexecutiveedge/', 'Instagram', array['personal-stylists']),
  ('wedding-aaha', 'Wedding Aaha', 'Wedding planning and decor, working since 2012, Mylapore, Chennai. Listed from their public WeddingBazaar page; HireForIt has not verified these details.', '10000'::integer, 'https://www.weddingbazaar.com/wedding-planners/chennai/wedding-aaha', 'WeddingBazaar', array['wedding-planners', 'event-decorators']),
  ('oh-yes-events', 'Oh Yes Events', 'Wedding planners for South Indian, fusion and destination weddings, Chromepet, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', '300000'::integer, 'https://www.instagram.com/ohyeseventsofficial/', 'Instagram', array['wedding-planners']),
  ('pranaya-weddings', 'Pranaya Weddings', 'Wedding and destination event planners, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/pranayaweddings/', 'Instagram', array['wedding-planners', 'event-decorators']),
  ('tale-of-two-weddings', 'Tale of Two Weddings', 'Wedding planners, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/taleoftwo_weddings/', 'Instagram', array['wedding-planners']),
  ('the-wedding-experience', 'The Wedding Experience', 'Wedding planning, design, decor and stationery, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/theweddingexperience/', 'Instagram', array['wedding-planners', 'event-decorators']),
  ('marriage-colours', 'Marriage Colours', 'Wedding design, planning and decor, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/marriage_colours/', 'Instagram', array['wedding-planners', 'event-decorators']),
  ('wedding-project-india', 'Wedding Project India', 'Wedding design company, Chennai. Listed from their public Instagram page; HireForIt has not verified these details.', null::integer, 'https://www.instagram.com/weddingprojectindia/', 'Instagram', array['wedding-planners', 'event-decorators']),
  ('shine-flora', 'Shine Flora', 'Wedding decorators, Injambakkam, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '100000'::integer, 'https://www.weddingwire.in/wedding-decorators/shine-flora--e487695', 'WeddingWire', array['event-decorators']),
  ('svs-decorator-events', 'SVS Decorator Events', 'Wedding and event decorators, Anna Salai, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '15000'::integer, 'https://www.weddingwire.in/wedding-decorators/svs-decorator-events--e396393', 'WeddingWire', array['event-decorators']),
  ('wedding-mela', 'Wedding Mela', 'Wedding decorators, Adyar, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '40000'::integer, 'https://www.weddingwire.in/wedding-decorators/wedding-mela-adyar--e316503', 'WeddingWire', array['event-decorators']),
  ('wedding-chakra', 'Wedding Chakra', 'Wedding decorators, Alandur, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '100000'::integer, 'https://www.weddingwire.in/wedding-decorators/wedding-chakra--e218469', 'WeddingWire', array['event-decorators']),
  ('smara-events', 'Smara Events', 'Wedding and event decorators, Tambaram, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '50000'::integer, 'https://www.weddingwire.in/wedding-decorators/smara-events--e465092', 'WeddingWire', array['event-decorators']),
  ('s-sarangan-flower-shop', 'S. Sarangan Flower Shop', 'Flower decoration for weddings and events, Mylapore, Chennai. Listed from their public WeddingWire page; HireForIt has not verified these details.', '50000'::integer, 'https://www.weddingwire.in/wedding-decorators/s-sarangan-flower-shop--e187547', 'WeddingWire', array['event-decorators']);

do $$
declare
  r record;
  uid uuid;
  cid uuid;
  chennai uuid := (select id from public.cities where slug = 'chennai');
begin
  for r in select * from listing_seed loop
    if exists (select 1 from public.creator_profiles where slug = r.slug) then
      raise notice 'Skipping %, slug already used', r.slug;
      continue;
    end if;
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
                            created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            r.slug || '@unclaimed.invalid', '{"provider":"none","providers":[]}',
            jsonb_build_object('full_name', r.name), now(), now());
    update public.profiles set city_id = chennai, onboarded_at = now() where id = uid;
    insert into public.creator_profiles (owner_id, display_name, slug, city_id, bio, starting_price_inr,
      is_unclaimed, public_url, source_name, source_checked_on, status)
    values (uid, r.name, r.slug, chennai, r.bio, r.price, true, r.url, r.source, date '2026-12-20', 'draft')
    returning id into cid;
    insert into public.creator_categories (creator_id, category_id)
    select cid, c.id from public.categories c where c.slug = any(r.cats);
    update public.creator_profiles set status = 'published' where id = cid;
  end loop;
end;
$$;

select count(*) as unclaimed_listings from public.creator_profiles where is_unclaimed and status = 'published';

commit;

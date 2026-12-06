-- ============================================================================
-- seed.sql — Realistic Demo Data (4 Teams, 20 Items, Sample Results & Schedules)
-- Safe to re-run using fixed UUIDs & ON CONFLICT DO NOTHING
-- ============================================================================

do $$
declare
  v_tenant_id   uuid := '00000000-0000-4000-8000-000000000001';
  v_festival_id uuid := '00000000-0000-4000-8000-000000000010';

  -- Categories
  v_cat_subjr   uuid := '00000000-0000-4000-8000-000000000101';
  v_cat_junior  uuid := '00000000-0000-4000-8000-000000000102';
  v_cat_senior  uuid := '00000000-0000-4000-8000-000000000103';

  -- 4 Teams
  v_team_1      uuid := '00000000-0000-4000-8000-000000000201';
  v_team_2      uuid := '00000000-0000-4000-8000-000000000202';
  v_team_3      uuid := '00000000-0000-4000-8000-000000000203';
  v_team_4      uuid := '00000000-0000-4000-8000-000000000204';

  -- 4 Stages
  v_stage_1     uuid := '00000000-0000-4000-8000-000000000301';
  v_stage_2     uuid := '00000000-0000-4000-8000-000000000302';
  v_stage_3     uuid := '00000000-0000-4000-8000-000000000303';
  v_stage_4     uuid := '00000000-0000-4000-8000-000000000304';

  -- Sample Published Result Headers
  v_res_1       uuid := '00000000-0000-4000-8000-000000000701';
  v_res_2       uuid := '00000000-0000-4000-8000-000000000702';
  v_res_3       uuid := '00000000-0000-4000-8000-000000000703';
  v_res_4       uuid := '00000000-0000-4000-8000-000000000704';
  v_res_5_draft uuid := '00000000-0000-4000-8000-000000000705';
begin
  -- 1. Tenant & Festival
  insert into public.tenants (id, slug, name, domain)
  values (v_tenant_id, 'demo-fest-2k26', '[YOUR INSTITUTION NAME]', 'https://your-fest-domain.example')
  on conflict (id) do nothing;

  insert into public.festivals (id, tenant_id, name, name_ml, year, tagline, tagline_ml, start_at, end_at, venue_address, contact_json)
  values (
    v_festival_id,
    v_tenant_id,
    '[FEST NAME]',
    '[ഫെസ്റ്റ് നാമം]',
    '2k26',
    '[YOUR FESTIVAL TAGLINE — WHERE KNOWLEDGE MEETS ARTISTRY]',
    '[അറിവും കലയും സംഗമിക്കുന്ന സർഗ്ഗോത്സവം]',
    '2026-12-20T09:00:00+05:30',
    '2026-12-22T21:00:00+05:30',
    '[CAMPUS ADDRESS, CITY, KERALA, INDIA]',
    '{"phone": "+91 98765 43210", "email": "fest@your-institution.example"}'::jsonb
  )
  on conflict (id) do nothing;

  -- 2. Categories
  insert into public.categories (id, tenant_id, festival_id, name, name_ml, name_ar, code, sort_order) values
    (v_cat_subjr,  v_tenant_id, v_festival_id, 'Sub-Junior', 'സബ്-ജൂനിയർ', 'البراعم', 'SUBJR', 1),
    (v_cat_junior, v_tenant_id, v_festival_id, 'Junior',     'ജൂനിയർ',     'الناشئة', 'JR',    2),
    (v_cat_senior, v_tenant_id, v_festival_id, 'Senior',     'സീനിയർ',     'الكبار',  'SR',    3)
  on conflict (id) do nothing;

  -- 3. 4 Teams
  insert into public.teams (id, tenant_id, festival_id, name, name_ml, code, color_hex) values
    (v_team_1, v_tenant_id, v_festival_id, 'Al-Qalam', 'അൽ-ഖലം', 'QLM', '#0B5D43'),
    (v_team_2, v_tenant_id, v_festival_id, 'Al-Bayan', 'അൽ-ബയാൻ', 'BYN', '#B45309'),
    (v_team_3, v_tenant_id, v_festival_id, 'Al-Noor',  'അൽ-നൂർ',  'NOR', '#1D4ED8'),
    (v_team_4, v_tenant_id, v_festival_id, 'Al-Fikr',  'അൽ-ഫിക്ർ', 'FKR', '#7C3AED')
  on conflict (id) do nothing;

  -- 4. Scoring Rules
  insert into public.scoring_rules (id, tenant_id, festival_id, name, is_group_rule) values
    ('00000000-0000-4000-8000-000000000251', v_tenant_id, v_festival_id, 'Standard Individual Rule', false),
    ('00000000-0000-4000-8000-000000000252', v_tenant_id, v_festival_id, 'Standard Group Rule', true)
  on conflict (id) do nothing;

  -- 5. Stages
  insert into public.stages (id, tenant_id, festival_id, name, name_ml, location, capacity) values
    (v_stage_1, v_tenant_id, v_festival_id, 'Main Auditorium', 'പ്രധാന വേദി', 'Central Block', 600),
    (v_stage_2, v_tenant_id, v_festival_id, 'Qalam Hall',      'ഖലം ഹാൾ',     'Academic Wing A', 250),
    (v_stage_3, v_tenant_id, v_festival_id, 'Bayan Pavilion',  'ബയാൻ പന്തൽ',  'East Courtyard', 300),
    (v_stage_4, v_tenant_id, v_festival_id, 'Creative Studio', 'ക്രിയേറ്റീവ് സ്റ്റുഡിയോ', 'Library Annex', 120)
  on conflict (id) do nothing;

  -- 6. 20 Competition Items (10 Stage + 10 Off-Stage)
  insert into public.items (id, tenant_id, festival_id, category_id, name, name_ml, name_ar, item_type, is_group, max_participants, code) values
    -- Stage Events (10)
    ('00000000-0000-4000-8000-000000000401', v_tenant_id, v_festival_id, v_cat_subjr,  'Qira''ath (Quran Recitation)', 'ഖിറാഅത്ത്', 'تلاوة القرآن', 'stage', false, 1, 'STG-01'),
    ('00000000-0000-4000-8000-000000000402', v_tenant_id, v_festival_id, v_cat_subjr,  'Malayalam Speech', 'മലയാള പ്രസംഗം', 'الخطابة بالمليالمية', 'stage', false, 1, 'STG-02'),
    ('00000000-0000-4000-8000-000000000403', v_tenant_id, v_festival_id, v_cat_junior, 'Arabic Elocution', 'അറബി പ്രസംഗം', 'الخطابة العربية', 'stage', false, 1, 'STG-03'),
    ('00000000-0000-4000-8000-000000000404', v_tenant_id, v_festival_id, v_cat_junior, 'English Oratory', 'ഇംഗ്ലീഷ് പ്രസംഗം', 'الخطابة الإنجليزية', 'stage', false, 1, 'STG-04'),
    ('00000000-0000-4000-8000-000000000405', v_tenant_id, v_festival_id, v_cat_junior, 'Mappila Song', 'മാപ്പിളപ്പാട്ട്', 'أنشودة مابيلا', 'stage', false, 1, 'STG-05'),
    ('00000000-0000-4000-8000-000000000406', v_tenant_id, v_festival_id, v_cat_senior, 'Urdu Speech', 'ഉറുദു പ്രസംഗം', 'الخطابة بالأردية', 'stage', false, 1, 'STG-06'),
    ('00000000-0000-4000-8000-000000000407', v_tenant_id, v_festival_id, v_cat_senior, 'Burda Recitation (Group)', 'ബുർദ ആലാപനം', 'إنشاد البردة', 'stage', true, 6, 'STG-07'),
    ('00000000-0000-4000-8000-000000000408', v_tenant_id, v_festival_id, v_cat_senior, 'Panel Debate', 'സംവാദം', 'المناظرة العلمية', 'stage', true, 4, 'STG-08'),
    ('00000000-0000-4000-8000-000000000409', v_tenant_id, v_festival_id, v_cat_subjr,  'Madh Song', 'മദ്ഹ് ഗാനം', 'المديح النبوي', 'stage', false, 1, 'STG-09'),
    ('00000000-0000-4000-8000-000000000410', v_tenant_id, v_festival_id, v_cat_senior, 'Extempore Symposium', 'ആശയ സംവാദം', 'الندوة الارتجالية', 'stage', false, 1, 'STG-10'),

    -- Creative Arts / Off-Stage Events (10)
    ('00000000-0000-4000-8000-000000000411', v_tenant_id, v_festival_id, v_cat_subjr,  'Arabic Calligraphy', 'അറബിക് കാലിഗ്രഫി', 'الخط العربي', 'off_stage', false, 1, 'OFF-01'),
    ('00000000-0000-4000-8000-000000000412', v_tenant_id, v_festival_id, v_cat_subjr,  'Pencil Drawing', 'പെൻസിൽ ഡ്രോയിംഗ്', 'الرسم بالقلم', 'off_stage', false, 1, 'OFF-02'),
    ('00000000-0000-4000-8000-000000000413', v_tenant_id, v_festival_id, v_cat_junior, 'Malayalam Essay Writing', 'മലയാള ഉപന്യാസ രചന', 'كتابة المقال', 'off_stage', false, 1, 'OFF-03'),
    ('00000000-0000-4000-8000-000000000414', v_tenant_id, v_festival_id, v_cat_junior, 'English Short Story', 'ഇംഗ്ലീഷ് ചെറുകഥ', 'القصة القصيرة', 'off_stage', false, 1, 'OFF-04'),
    ('00000000-0000-4000-8000-000000000415', v_tenant_id, v_festival_id, v_cat_junior, 'Arabic Poetry Writing', 'അറബി കവിതാ രചന', 'الشعر العربي', 'off_stage', false, 1, 'OFF-05'),
    ('00000000-0000-4000-8000-000000000416', v_tenant_id, v_festival_id, v_cat_senior, 'Islamic Heritage Quiz', 'ഇസ്‌ലാമിക ചരിത്ര ക്വിസ്', 'المسابقة الثقافية', 'off_stage', true, 2, 'OFF-06'),
    ('00000000-0000-4000-8000-000000000417', v_tenant_id, v_festival_id, v_cat_senior, 'Digital Poster Design', 'ഡിജിറ്റൽ പോസ്റ്റർ ഡിസൈൻ', 'تصميم الملصقات', 'off_stage', false, 1, 'OFF-07'),
    ('00000000-0000-4000-8000-000000000418', v_tenant_id, v_festival_id, v_cat_senior, 'Translation (Arabic-Malayalam)', 'പരിഭാഷ (അറബി-മലയാളം)', 'الترجمة الفورية', 'off_stage', false, 1, 'OFF-08'),
    ('00000000-0000-4000-8000-000000000419', v_tenant_id, v_festival_id, v_cat_senior, 'Editorial Magazine Layout', 'മാഗസിൻ എഡിറ്റോറിയൽ', 'تحرير المجلة', 'off_stage', true, 3, 'OFF-09'),
    ('00000000-0000-4000-8000-000000000420', v_tenant_id, v_festival_id, v_cat_subjr,  'Malayalam Poem Composition', 'മലയാള കവിതാ രചന', 'الشعر المليالمي', 'off_stage', false, 1, 'OFF-10')
  on conflict (id) do nothing;

  -- 7. Sample Candidates (12 across 4 teams & 3 categories)
  insert into public.candidates (id, tenant_id, festival_id, team_id, category_id, chest_number, slug, full_name, full_name_ml, full_name_ar) values
    ('00000000-0000-4000-8000-000000000501', v_tenant_id, v_festival_id, v_team_1, v_cat_subjr,  '101', 'muhammad-sinan-101',   'Muhammad Sinan',   'മുഹമ്മദ് സിനാൻ',   'محمد سنان'),
    ('00000000-0000-4000-8000-000000000502', v_tenant_id, v_festival_id, v_team_2, v_cat_subjr,  '102', 'ahmad-rashid-102',     'Ahmad Rashid',     'അഹ്മദ് റാഷിദ്',    'أحمد راشد'),
    ('00000000-0000-4000-8000-000000000503', v_tenant_id, v_festival_id, v_team_3, v_cat_subjr,  '103', 'abdullah-faris-103',   'Abdullah Faris',   'അബ്ദുല്ല ഫാരിസ്',   'عبد الله فارس'),
    ('00000000-0000-4000-8000-000000000504', v_tenant_id, v_festival_id, v_team_4, v_cat_subjr,  '104', 'salman-shamil-104',    'Salman Shamil',    'സൽമാൻ ശാമിൽ',     'سلمان شامل'),
    ('00000000-0000-4000-8000-000000000505', v_tenant_id, v_festival_id, v_team_1, v_cat_junior, '201', 'muhammad-nihal-201',   'Muhammad Nihal',   'മുഹമ്മദ് നിഹാൽ',   'محمد نهال'),
    ('00000000-0000-4000-8000-000000000506', v_tenant_id, v_festival_id, v_team_2, v_cat_junior, '202', 'anas-ibrahim-202',     'Anas Ibrahim',     'അനസ് ഇബ്രാഹിം',    'أنس إبراهيم'),
    ('00000000-0000-4000-8000-000000000507', v_tenant_id, v_festival_id, v_team_3, v_cat_junior, '203', 'ziyad-rahman-203',     'Ziyad Rahman',     'സിയാദ് റഹ്മാൻ',     'زياد رحمن'),
    ('00000000-0000-4000-8000-000000000508', v_tenant_id, v_festival_id, v_team_4, v_cat_junior, '204', 'shahin-kabeer-204',    'Shahin Kabeer',    'ഷഹീൻ കബീർ',       'شاهين كبير'),
    ('00000000-0000-4000-8000-000000000509', v_tenant_id, v_festival_id, v_team_1, v_cat_senior, '301', 'muhammad-shafeeq-301', 'Muhammad Shafeeq', 'മുഹമ്മദ് ഷഫീഖ്',   'محمد شفيق'),
    ('00000000-0000-4000-8000-000000000510', v_tenant_id, v_festival_id, v_team_2, v_cat_senior, '302', 'hisham-ali-302',       'Hisham Ali',       'ഹിഷാം അലി',        'هشام علي'),
    ('00000000-0000-4000-8000-000000000511', v_tenant_id, v_festival_id, v_team_3, v_cat_senior, '303', 'fawaz-kareem-303',     'Fawaz Kareem',     'ഫവാസ് കരീം',       'فواز كريم'),
    ('00000000-0000-4000-8000-000000000512', v_tenant_id, v_festival_id, v_team_4, v_cat_senior, '304', 'irfan-yousuf-304',     'Irfan Yousuf',     'ഇർഫാൻ യൂസുഫ്',      'عرفان يوسف')
  on conflict (id) do nothing;

  -- 8. Sample Schedules
  insert into public.schedules (id, tenant_id, festival_id, item_id, stage_id, day_label, start_time, end_time, status) values
    ('00000000-0000-4000-8000-000000000601', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000401', v_stage_1, 'Day 1', '2026-12-20T09:30:00+05:30', '2026-12-20T11:00:00+05:30', 'completed'),
    ('00000000-0000-4000-8000-000000000602', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000403', v_stage_2, 'Day 1', '2026-12-20T11:30:00+05:30', '2026-12-20T13:00:00+05:30', 'completed'),
    ('00000000-0000-4000-8000-000000000603', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000411', v_stage_4, 'Day 1', '2026-12-20T14:00:00+05:30', '2026-12-20T15:30:00+05:30', 'completed'),
    ('00000000-0000-4000-8000-000000000604', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000407', v_stage_1, 'Day 2', '2026-12-21T10:00:00+05:30', '2026-12-21T12:00:00+05:30', 'live'),
    ('00000000-0000-4000-8000-000000000605', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000416', v_stage_3, 'Day 2', '2026-12-21T14:00:00+05:30', '2026-12-21T16:00:00+05:30', 'scheduled'),
    ('00000000-0000-4000-8000-000000000606', v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000408', v_stage_1, 'Day 3', '2026-12-22T15:00:00+05:30', '2026-12-22T17:30:00+05:30', 'scheduled')
  on conflict (id) do nothing;

  -- 9. Sample Judges
  insert into public.judges (id, tenant_id, festival_id, full_name, specialization) values
    ('00000000-0000-4000-8000-000000000651', v_tenant_id, v_festival_id, 'Usthad Abdul Hakeem Hudawi', 'Qira''ath & Arabic Oratory'),
    ('00000000-0000-4000-8000-000000000652', v_tenant_id, v_festival_id, 'Dr. Shareefudeen', 'Literature & Essay'),
    ('00000000-0000-4000-8000-000000000653', v_tenant_id, v_festival_id, 'Kalligrapher Rasheed', 'Arabic Calligraphy & Arts')
  on conflict (id) do nothing;

  -- 10. Sample Results (4 Published + 1 Draft to verify RLS hides unpublished)
  insert into public.results (id, tenant_id, festival_id, item_id, schedule_id, is_published, published_at) values
    (v_res_1,       v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000601', true,  '2026-12-20T12:00:00+05:30'),
    (v_res_2,       v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000602', true,  '2026-12-20T14:00:00+05:30'),
    (v_res_3,       v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000411', '00000000-0000-4000-8000-000000000603', true,  '2026-12-20T16:15:00+05:30'),
    (v_res_4,       v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000413', null,                                   true,  '2026-12-20T17:30:00+05:30'),
    (v_res_5_draft, v_tenant_id, v_festival_id, '00000000-0000-4000-8000-000000000406', null,                                   false, null)
  on conflict (id) do nothing;

  insert into public.result_entries (id, tenant_id, result_id, candidate_id, team_id, position, grade, total_marks, points_awarded) values
    -- Qira'ath (Published)
    ('00000000-0000-4000-8000-000000000801', v_tenant_id, v_res_1, '00000000-0000-4000-8000-000000000501', v_team_1, 1, 'A', 92.5, 10),
    ('00000000-0000-4000-8000-000000000802', v_tenant_id, v_res_1, '00000000-0000-4000-8000-000000000502', v_team_2, 2, 'A', 88.0, 8),
    ('00000000-0000-4000-8000-000000000803', v_tenant_id, v_res_1, '00000000-0000-4000-8000-000000000503', v_team_3, 3, 'B', 79.0, 4),

    -- Arabic Elocution (Published)
    ('00000000-0000-4000-8000-000000000804', v_tenant_id, v_res_2, '00000000-0000-4000-8000-000000000506', v_team_2, 1, 'A', 91.0, 10),
    ('00000000-0000-4000-8000-000000000805', v_tenant_id, v_res_2, '00000000-0000-4000-8000-000000000505', v_team_1, 2, 'A', 87.5, 8),
    ('00000000-0000-4000-8000-000000000806', v_tenant_id, v_res_2, '00000000-0000-4000-8000-000000000508', v_team_4, 3, 'A', 84.0, 6),

    -- Arabic Calligraphy (Published)
    ('00000000-0000-4000-8000-000000000807', v_tenant_id, v_res_3, '00000000-0000-4000-8000-000000000503', v_team_3, 1, 'A', 94.0, 10),
    ('00000000-0000-4000-8000-000000000808', v_tenant_id, v_res_3, '00000000-0000-4000-8000-000000000501', v_team_1, 2, 'A', 89.5, 8),
    ('00000000-0000-4000-8000-000000000809', v_tenant_id, v_res_3, '00000000-0000-4000-8000-000000000504', v_team_4, 3, 'B', 76.0, 4),

    -- Malayalam Essay Writing (Published)
    ('00000000-0000-4000-8000-000000000810', v_tenant_id, v_res_4, '00000000-0000-4000-8000-000000000508', v_team_4, 1, 'A', 90.0, 10),
    ('00000000-0000-4000-8000-000000000811', v_tenant_id, v_res_4, '00000000-0000-4000-8000-000000000507', v_team_3, 2, 'A', 85.0, 8),
    ('00000000-0000-4000-8000-000000000812', v_tenant_id, v_res_4, '00000000-0000-4000-8000-000000000505', v_team_1, 3, 'B', 75.0, 4),

    -- Urdu Speech (UNPUBLISHED DRAFT — must NOT appear in public queries)
    ('00000000-0000-4000-8000-000000000813', v_tenant_id, v_res_5_draft, '00000000-0000-4000-8000-000000000509', v_team_1, 1, 'A', 95.0, 10)
  on conflict (id) do nothing;

  -- 11. Sample Gallery & Notification
  insert into public.gallery (id, tenant_id, festival_id, day_label, title, title_ml, object_key, public_url, fingerprint_hash, is_public) values
    ('00000000-0000-4000-8000-000000000901', v_tenant_id, v_festival_id, 'Day 1', 'Inaugural Session', 'ഉദ്ഘാടന സമ്മേളനം', 'demo/day1-inauguration.webp', '/assets/gallery-placeholder-1.webp', 'demo-hash-1', true),
    ('00000000-0000-4000-8000-000000000902', v_tenant_id, v_festival_id, 'Day 1', 'Arabic Calligraphy Showcase', 'അറബിക് കാലിഗ്രഫി പ്രദർശനം', 'demo/day1-calligraphy.webp', '/assets/gallery-placeholder-2.webp', 'demo-hash-2', true)
  on conflict (id) do nothing;

  insert into public.notifications (id, tenant_id, festival_id, target_role, title, body, priority) values
    ('00000000-0000-4000-8000-000000000951', v_tenant_id, v_festival_id, 'all', 'Welcome to [FEST NAME 2k26]', 'Day 1 Qira''ath, Arabic Elocution, and Calligraphy results are now published!', 'normal')
  on conflict (id) do nothing;
end $$;

-- =============================================================================
-- Valtier Financial Group — Optional Seed Data for Supabase
-- Run AFTER supabase/schema.sql in Supabase SQL Editor.
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- =============================================================================

-- TIP: After registering your own account on the app, grant yourself admin access:
-- UPDATE public.profiles SET role = 'admin' WHERE lower(email) = 'your-admin-email@example.com';

insert into public.profiles (
  id, role, member_status, first_name, last_name, full_name, username, email, phone,
  address_line1, address_line2, city, state, zip_code, country, date_of_birth,
  client_number, transfer_pin, daily_limit, primary_account_id,
  kyc_status, kyc_approved_date, kyc_ssn, kyc_front_file, kyc_back_file
) values
  (
    'mem-1', 'admin', 'Active', 'Demo', 'User', 'Demo User', 'demouser', 'demo@example.com', '',
    '1 Sample Street', '', 'New York', 'NY', '10170', 'United States', '1990-01-01',
    'C-000000', '1234', 500000.00, 'a1',
    'Approved', '11/12/2026', '***-**-4821', 'government_id_front.jpg', 'government_id_back.jpg'
  ),
  (
    'mem-2', 'member', 'Active', 'Sarah', 'Morris', 'Sarah Morris', 'sarahmorris', 'sarah.morris@example.com', '+1 (212) 555-0194',
    '420 Madison Ave, Suite 900', '', 'New York', 'NY', '10017', 'United States', '1988-07-22',
    'C-104821', '4821', 250000.00, 'm2-a1',
    'Pending Review', '', '***-**-7710', 'passport_front.jpg', 'utility_bill.pdf'
  ),
  (
    'mem-3', 'member', 'Active', 'Marcus', 'Vance', 'Marcus Vance', 'mvance', 'marcus.vance@example.com', '+44 20 7946 0821',
    '18 Bishopsgate', 'Floor 14', 'London', 'LDN', 'EC2N 4BQ', 'United Kingdom', '1984-03-11',
    'C-209344', '9090', 750000.00, 'm3-a1',
    'Approved', '08/06/2025', '***-**-9104', 'uk_passport_scan.jpg', 'residence_proof.pdf'
  )
on conflict (id) do nothing;

insert into public.bank_accounts (
  id, member_id, name, type, account_number, masked_number, routing_number, iban, swift, balance, status, opened_at
) values
  ('a1', 'mem-1', 'Savings', 'Savings', '1000000000', '**** 0000', '251480576', 'US89 VALT 2514 8057 6000 0000', 'VALTUS33', 25000.00, 'Active', '2024-03-14'),
  ('a2', 'mem-1', 'Checking', 'Checking', '1000001111', '**** 1111', '251480576', 'US89 VALT 2514 8057 6000 1111', 'VALTUS33', 8500.00, 'Active', '2024-05-02'),
  ('a3', 'mem-1', 'Business', 'Business', '1000002222', '**** 2222', '251480576', 'US89 VALT 2514 8057 6000 2222', 'VALTUS33', 14750.00, 'Active', '2024-09-18'),
  ('m2-a1', 'mem-2', 'Savings', 'Savings', '1000048210', '**** 8210', '251480576', 'US89 VALT 2514 8057 6004 8210', 'VALTUS33', 64200.00, 'Active', '2025-02-19'),
  ('m2-a2', 'mem-2', 'Checking', 'Checking', '1000048211', '**** 8211', '251480576', 'US89 VALT 2514 8057 6004 8211', 'VALTUS33', 19350.00, 'Active', '2025-02-19'),
  ('m3-a1', 'mem-3', 'Business', 'Business', '1000093440', '**** 3440', '251480576', 'US89 VALT 2514 8057 6009 3440', 'VALTUS33', 142800.00, 'Active', '2025-08-04'),
  ('m3-a2', 'mem-3', 'Investment', 'Investment', '1000093441', '**** 3441', '251480576', 'US89 VALT 2514 8057 6009 3441', 'VALTUS33', 89500.00, 'Active', '2025-09-12')
on conflict (id) do nothing;

insert into public.transactions (
  id, member_id, account_id, type, amount, status, category, date_label, date_short, description, from_account, to_account, sender_email, recipient_email, bank_name, reference
) values
  ('#x1', 'mem-1', 'a1', 'deposit', 5000.00, 'approved', 'Income', 'Dec 10, 2026, 09:15 AM', '12/10/2026', 'Deposit', null, 'Savings (**** 0000)', null, null, null, 'VFG-DEP-20261210-01'),
  ('#x2', 'mem-1', 'a2', 'payment', -450.00, 'approved', 'Bills', 'Dec 08, 2026, 09:15 AM', '12/08/2026', 'Electric bill', 'Checking (**** 1111)', 'Metro Power Utility', null, null, null, 'VFG-PAY-20261208-02'),
  ('#x3', 'mem-1', 'a1', 'transfer', -7000.00, 'pending', 'Transfer', 'Dec 05, 2026, 09:15 AM', '12/05/2026', 'Transfer Received', 'Savings (**** 0000)', 'External Beneficiary (**** 8841)', 'sample.sender@example.com', null, null, 'VFG-TRF-20261205-03'),
  ('#x4', 'mem-1', 'a2', 'withdrawal', -1200.00, 'approved', 'Shopping', 'Dec 02, 2026, 09:15 AM', '12/02/2026', 'ATM withdrawal', 'Checking (**** 1111)', null, null, null, null, 'VFG-ATM-20261202-04'),
  ('#x5', 'mem-1', 'a3', 'deposit', 12000.00, 'approved', 'Income', 'Nov 27, 2026, 09:15 AM', '11/27/2026', 'Client payment', null, 'Business (**** 2222)', null, null, null, 'VFG-DEP-20261127-05'),
  ('#x6', 'mem-1', 'a3', 'wire transfer', -3000.00, 'approved', 'Transfer', 'Nov 21, 2026, 09:15 AM', '11/21/2026', 'Wire transfer', 'Business (**** 2222)', 'Global Partner Account', null, 'partner@example.com', 'Zurich Commercial Bank', 'VFG-WIR-20261121-06'),
  ('#x101', 'mem-2', 'm2-a1', 'deposit', 18500.00, 'approved', 'Income', 'Dec 09, 2026, 02:30 PM', '12/09/2026', 'Retainer wire credit', null, 'Savings (**** 8210)', null, null, null, 'VFG-DEP-20261209-101'),
  ('#x102', 'mem-2', 'm2-a1', 'wire transfer', -12500.00, 'pending', 'Transfer', 'Dec 11, 2026, 10:05 AM', '12/11/2026', 'Property escrow wire', 'Savings (**** 8210)', 'First Title Escrow (**** 9901)', null, 'escrow@firsttitle.example', 'First Republic Escrow', 'VFG-WIR-20261211-102'),
  ('#x201', 'mem-3', 'm3-a1', 'deposit', 45000.00, 'approved', 'Income', 'Dec 06, 2026, 04:10 PM', '12/06/2026', 'Q4 advisory settlement', null, 'Business (**** 3440)', null, null, null, 'VFG-DEP-20261206-201')
on conflict (id) do nothing;

insert into public.virtual_cards (
  id, member_id, account_id, network, card_number, expiry, cvv, account_number, holder_name, daily_limit, balance, status, requested_at, label
) values
  ('card-1', 'mem-1', 'a1', 'VISA', '4000000000001234', '11/29', '842', '1000000000', 'Demo User', 100000.00, 25000.00, 'approved', '11/1/2026', 'Primary Virtual Visa'),
  ('card-m2-1', 'mem-2', 'm2-a2', 'MASTERCARD', '5425190022108831', '08/30', '319', '1000048211', 'Sarah Morris', 25000.00, 19350.00, 'pending', '12/10/2026', 'Travel Expense Card'),
  ('card-m3-1', 'mem-3', 'm3-a1', 'VISA', '4532881044009912', '12/30', '604', '1000093440', 'Marcus Vance', 150000.00, 142800.00, 'approved', '09/15/2025', 'Corporate Executive Visa')
on conflict (id) do nothing;

insert into public.notifications (id, member_id, title, message, date_label, read) values
  ('n1', 'mem-1', 'Deposit received', 'Your deposit of $5,000.00 was approved.', '12/10/2026, 9:15:00 AM', false),
  ('n2', 'mem-1', 'Welcome', 'Welcome to Valtier Financial Group.', '11/11/2026, 9:15:00 AM', true),
  ('m2-n1', 'mem-2', 'KYC Documents Received', 'Your identity documents are currently under compliance review.', '12/10/2026, 11:20:00 AM', false),
  ('m3-n1', 'mem-3', 'Settlement Cleared', 'Your $45,000.00 Q4 advisory settlement has cleared.', '12/06/2026, 4:10:00 PM', true)
on conflict (id) do nothing;

insert into public.support_tickets (
  id, member_id, name, email, phone, category, priority, subject, message, status, created_at_label
) values
  ('TKT-90412', 'mem-2', 'Sarah Morris', 'sarah.morris@example.com', '+1 (212) 555-0194', 'Transfers & Wire', 'Urgent', 'Expedite Escrow Wire Approval', 'Please review and release my $12,500 wire transfer to First Title Escrow before 4 PM EST.', 'Open', '12/11/2026')
on conflict (id) do nothing;

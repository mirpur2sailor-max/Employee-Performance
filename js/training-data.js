/* Default joining checklist, taken from the "Check List" sheet of New_Employee_Joining_Checklist.xlsx.
   Questions come from the outlet's "Work Checklist" and "VM 15 Golden Rules" sheets and general fire/iron safety.
   The admin can change everything in the Training tab; saved changes override this file. */
(function () {
  /* q(question, correct, wrong, wrong) - the correct option is moved to a fixed but mixed position */
  let n = 0;
  const q = (text, right, w1, w2) => { const o = [w1, w2], a = (n++ * 2 + 1) % 3; o.splice(a, 0, right); return { q: text, o, a }; };
  const items = [];
  const add = (area, day, title, type, questions) => items.push({ id: 'c' + String(items.length + 1).padStart(2, '0'), area, day, title, type, note: '', questions: questions || [] });

  let A = 'Attendance & Documentation', D = '1-3';
  add(A, D, 'Submit all necessary documents to the HR department', 'admin');
  add(A, D, 'Send appointment letter receiving acknowledgement copy to HR', 'admin');
  add(A, D, 'Open a DBBL bank account and share the account number with HR', 'admin');
  add(A, D, 'Receive the staff ID and activate it on the attendance face punch machine', 'admin');
  add(A, D, 'Enlist the employee name in the attendance register and Excel file', 'admin');
  add(A, D, 'Brief about Attendance & Leave Management', 'quiz', [
    q('শোরুমে প্রবেশের পর প্রথমে কী করতে হবে?', 'হাজিরা খাতায় স্বাক্ষর এবং আইডি কার্ড পাঞ্চ', 'সরাসরি সেকশনে গিয়ে কাজ শুরু', 'চা বিরতিতে যাওয়া')]);
  add(A, D, 'Ensure proper uniform and grooming', 'quiz', [
    q('সেলস এসোসিয়েটের ড্রেস কেমন থাকতে হবে?', 'পরিষ্কার, আয়রন করা এবং ইন করা', 'পরিষ্কার হলেই হবে, আয়রন জরুরি নয়', 'নিজের পছন্দমতো যেকোনো পোশাক'),
    q('জুতার ক্ষেত্রে নিয়ম কী?', 'পালিশ করা এবং পরিচ্ছন্ন', 'যেকোনো স্যান্ডেল চলবে', 'শুধু নতুন হলেই হবে')]);
  add(A, D, 'Add the employee phone number to the communication group', 'admin');
  add(A, D, 'Create POS ID and Stock Checking App ID', 'admin');
  add(A, D, 'Assign a section and ensure the day-off duty roster', 'admin');
  add(A, D, 'Update employee profile in Performance Hub database', 'admin');
  add(A, D, 'Set daily target for the new employee', 'admin');
  add(A, D, 'Give all app links, install them on the phone and guide', 'admin');

  A = 'Orientation';
  add(A, D, 'Sailor & Epyllion Philosophy', 'quiz');
  add(A, D, 'Career Guideline & Opportunity', 'quiz');
  add(A, D, 'Product Exchange Policy', 'quiz');
  add(A, D, 'Entire Outlet Visit & knowledge sharing', 'admin');
  add(A, D, 'Product Folding', 'quiz');
  add(A, D, 'Product Ironing', 'quiz', [
    q('আয়রন ব্যবহার শেষে সবার আগে কী করবেন?', 'সুইচ বন্ধ করে প্লাগ খুলে নিরাপদ স্থানে রাখব', 'চালু রেখেই অন্য কাজে যাব', 'কাপড়ের উপর রেখে দেব'),
    q('নিজ সেকশনের প্রোডাক্টের ক্ষেত্রে কী নিশ্চিত করতে হবে?', 'সকল প্রোডাক্ট আয়রন করা', 'শুধু নতুন প্রোডাক্ট আয়রন করা', 'কাস্টমার চাইলে তখন আয়রন করা')]);
  add(A, D, 'Cleaning & Dusting', 'quiz', [
    q('নিজ সেকশন কখন পরিপূর্ণভাবে পরিষ্কার করতে হবে?', 'প্রতিদিন সকালে', 'সপ্তাহে একদিন', 'শুধু ভিজিটের আগে'),
    q('ডিসপ্লে ডিভাইসে দাগ বা ময়লা দেখলে কী করবেন?', 'সঠিকভাবে পরিষ্কার করব', 'কাপড় দিয়ে ঢেকে রাখব', 'ছুটির দিন পর্যন্ত অপেক্ষা করব')]);
  add(A, D, 'Size & Measurement', 'quiz', [
    q('পণ্য ডিসপ্লেতে সাইজ কীভাবে সাজাতে হবে?', 'ছোট থেকে বড় বা বড় থেকে ছোট, ধারাবাহিকভাবে', 'যেভাবে হাতে আসে সেভাবে', 'শুধু বড় সাইজ সামনে')]);
  add(A, D, 'Brief about Price Tag, Style Number, Barcode and Color', 'quiz', [
    q('হাতে লেখা বারকোড পেলে কী করবেন?', 'উঠিয়ে PMC থেকে স্ক্যানযোগ্য নতুন বারকোড লাগাব', 'যেমন আছে তেমন রাখব', 'বারকোড ফেলে দিয়ে প্রোডাক্ট ডিসপ্লে করব'),
    q('ডিসপ্লের প্রোডাক্টে কী অবশ্যই থাকতে হবে?', 'বারকোড', 'হাতে লেখা দামের কাগজ', 'কিছুই লাগে না')]);
  add(A, D, 'How to use the Washroom & Dining Room', 'quiz');
  add(A, D, 'Break Time Management (Tea, Lunch, Snacks, Namaz)', 'quiz', [
    q('লাঞ্চ ও চা বিরতির নিয়ম কী?', 'নির্ধারিত সময় মেনে চলা, অতিরিক্ত সময় নষ্ট না করা', 'কাজ কম থাকলে যতক্ষণ ইচ্ছা', 'কাউকে না জানিয়ে যেকোনো সময়')]);

  A = 'Back Store'; D = '4-5';
  add(A, D, 'Goods Receiving & Transfer', 'quiz', [
    q('নতুন কালেকশন আসা মাত্র কী করবেন?', 'প্রোডাক্ট বুঝে নিয়ে সকল স্টাইল-কালার ডিসপ্লে নিশ্চিত করব', 'কার্টনেই রেখে দেব', 'পুরনো স্টক শেষ হওয়া পর্যন্ত অপেক্ষা করব')]);
  add(A, D, 'Back Store Organization', 'quiz', [
    q('স্টোর প্রতিদিন কমপক্ষে কতক্ষণ গুছিয়ে রাখতে সময় দিতে হবে?', '৩০ থেকে ৬০ মিনিট', '৫ মিনিট', 'মাসে একবারই যথেষ্ট')]);
  add(A, D, 'Category-wise Goods Storing', 'quiz');
  add(A, D, 'Footwear Storing', 'quiz');
  add(A, D, 'Blazer Storing', 'quiz');
  add(A, D, 'Other Items Storing', 'quiz');
  add(A, D, 'Device, Hanger, Poly and Carton Management', 'quiz');

  [['Kids', '6-9'], ['Mens', '10-12'], ['Womens', '13-15']].forEach(([area, day]) => {
    add(area, day, 'Display Device Introduction (Frontal, Slidal, Loose Device etc.)', 'quiz');
    add(area, day, 'Garments Display Guidelines (Fabric, Design, Color etc.)', 'quiz', [
      q('ডিসপ্লেতে কিসের সামঞ্জস্য বজায় রাখতে হবে?', 'কালার এবং স্টাইলের', 'শুধু দামের', 'কোনো সামঞ্জস্যের দরকার নেই'),
      q('ত্রুটিপূর্ণ প্রোডাক্ট পেলে কী করবেন?', 'ডিসপ্লে থেকে উঠিয়ে কোয়ালিটি চেক করে অন্য প্রোডাক্ট দেব', 'পিছনের দিকে ঘুরিয়ে রাখব', 'ডিসকাউন্ট বলে ডিসপ্লেতেই রাখব')]);
    add(area, day, 'Footwear & Accessories Display Guidelines', 'quiz', [
      q('PU এবং PREMIUM জুতা কীভাবে ডিসপ্লে করবেন?', 'আলাদা আলাদা', 'একসাথে মিশিয়ে', 'শুধু PREMIUM জুতা ডিসপ্লে করব')]);
    add(area, day, 'Common Sense of VM (e.g. Shirt with Tie)', 'quiz', [
      q('ভিএম-এর "থ্রী-র নিয়ম" (Rule of Three) কোথায় কাজে লাগে?', 'পণ্য তিনটির দলে সাজিয়ে আকর্ষণীয় করতে', 'দিনে তিনবার দাম বদলাতে', 'তিনজন মিলে একজন কাস্টমার দেখতে')]);
  });

  A = 'Training'; D = '16-30';
  add(A, D, 'Communication & Body Language', 'quiz', [
    q('কাস্টমারের সাথে আচরণ কেমন হবে?', 'ভদ্র, কোনো আপত্তিকর আচরণ নয়', 'কাস্টমার রাগ করলে পাল্টা রাগ', 'ব্যস্ত থাকলে উপেক্ষা')]);
  add(A, D, 'Customer Service Excellence', 'quiz', [
    q('আমাদের আউটলেটে প্রোডাক্ট না থাকলে কী করবেন?', 'অন্য আউটলেটে খুঁজব, না পেলে বিকল্প প্রোডাক্ট দেখাব', 'সাথে সাথে "নেই" বলে দেব', 'কাস্টমারকে অন্য ব্র্যান্ডে পাঠাব'),
    q('ট্রায়াল রুমে প্রোডাক্ট দেওয়ার সময় কী করতে হবে?', 'গুনে দেওয়া এবং বের হওয়ার সময় বুঝে নেওয়া', 'গোনার দরকার নেই', 'কাস্টমারকেই গুনতে বলা')]);
  add(A, D, 'Product Knowledge', 'quiz', [
    q('ডিসপ্লের প্রোডাক্ট কখন বিক্রি করা যাবে?', 'যখন সেটি লাস্ট পিস', 'সবসময় ডিসপ্লে থেকেই', 'কখনোই না, লাস্ট পিস হলেও')]);
  add(A, D, 'Emotional Intelligence', 'quiz');
  add(A, D, 'Code of Conduct (COC)', 'quiz');
  add(A, D, 'Fire & Safety', 'quiz', [
    q('অগ্নিনির্বাপক যন্ত্র ব্যবহারের PASS নিয়ম কোনটি?', 'পিন টানা, গোড়ায় তাক করা, হাতল চাপা, এপাশ-ওপাশ ঘোরানো', 'হাতল চাপা, দৌড়ানো, পিন টানা, ফেলে দেওয়া', 'পানি ঢালা, পিন টানা, অপেক্ষা করা, চলে যাওয়া'),
    q('বৈদ্যুতিক আগুনে কী ব্যবহার করা যাবে না?', 'পানি', 'CO2 এক্সটিংগুইশার', 'ড্রাই পাউডার এক্সটিংগুইশার')]);
  add(A, D, 'Product Inventory & Safety', 'quiz', [
    q('কোনো স্টাইলের সাইজ শেষ হয়ে গেলে কী করবেন?', '"জিরো স্টক গুডস" রিকোয়ারমেন্ট দিয়ে হাতে পাওয়া পর্যন্ত ফলোআপ', 'ডিসপ্লে খালি রেখে দেব', 'কিছুই করার নেই')]);
  add(A, D, 'VM & Display: 15 Golden Rules', 'quiz', [
    q('গোল্ডেন রুলস অনুযায়ী ডিসপ্লেতে কী তৈরি করা উচিত?', 'একটি ফোকাল পয়েন্ট', 'যত বেশি সম্ভব ভিড়', 'অন্ধকার কোণ'),
    q('নিচের কোনটি গোল্ডেন রুল?', 'নিয়মিত প্রদর্শন পরিবর্তন করা', 'একই ডিসপ্লে সারা বছর রাখা', 'কাস্টমারকে পণ্য ছুঁতে না দেওয়া')]);

  window.DEFAULT_TRAINING = {
    items,
    grades: [['A+', 95], ['A', 80], ['B', 60], ['C', 40], ['D', 0]],
    required: ['photo', 'designation', 'section', 'joining', 'mobile', 'dob', 'address', 'emergency', 'education']
  };
})();

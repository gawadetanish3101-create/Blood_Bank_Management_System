drop database if exists Blood_Bank_Management_System;
create database if not exists Blood_Bank_Management_System;
use Blood_Bank_Management_System;

create table if not exists donor (
donor_id int primary key,
name varchar(100) not null,
age int check(age>=18),
blood_group varchar(10) not null, 
phone varchar(15) unique,
city varchar(50) default 'Unknown',
email varchar(100) unique
);

insert into donor value
(1, 'Rohi Sharma', 22, 'A+', '9876543210', 'Mumbai', 'rohi@gmail.com'),
(2, 'Amit Patil', 25, 'B+', '9876543211', 'Thane', 'amit@gmail.com'),
(3, 'Sneha More', 21, 'O+', '9876543212', 'Pune', 'sneha@gmail.com'),
(4, 'Mahika Desai', 24, 'AB+', '9876543213', 'Dombivli', 'mahika@gmail.com'),
(5, 'Priya Shah', 23, 'A-', '9876543214', 'Kalyan', 'priya@gmail.com'),
(6, 'Akash Kulkarni', 26, 'B-', '9876543215', 'Nagpur', 'akash@gmail.com'),
(7, 'Neha Joshi', 22, 'O-', '9876543216', 'Dombivli', 'neha@gmail.com'),
(8, 'Vikas Singh', 27, 'AB-', '9876543217', 'Mumbai', 'vikas@gmail.com'),
(9, 'Pooja Nair', 20, 'A+', '9876543218', 'Thane', 'pooja@gmail.com'),
(10, 'Sagar Pawar', 28, 'B+', '9876543219', 'Pune', 'sagar@gmail.com');

create table if not exists hospital(
hospital_id int primary key,
Address text,
city varchar(30),
phone char(10) unique,
register_number int,
contact_persson varchar(20)
);

insert into hospital(hospital_id,Address,city,phone,register_number,contact_persson)
values(1,'Ab','Mumbai','111222233',2,'79606905'),
	(2,'baj','Navi_Mumbai','2221333',1,'7506905'),
	(3,'FADSF','Stara','555566',6,'7960675'),
	(4,'janta','Mumbai','77113345',3,'7965905'),
	(5,'darbar','Mumbai','997755',4,'7606905'),
	(6,'airoli','Newmumbai','1166334',5,'796776905'),
	(7,'fisol','Mumbai','883355',4,'7960685'),
	(8,'shad','Satra','12345767',5,'79606985'),
	(9,'bbda','Mumbai','876543',7,'7966905'),
	(10,'asd','Nashik','6628648',8,'7946905');

create table if not exists recipient (
recipient_id int primary key,
hospital_id int,
name varchar(100) not null,
age int check (age >= 0),
blood_group varchar(10) not null,
phone varchar(15) unique,
city varchar(50) default 'Unknown',
gender varchar(20) not null,
foreign key(hospital_id) 
references hospital (hospital_id)
);

INSERT INTO recipient
(recipient_id, hospital_id, name, age, blood_group, phone, city, gender)
VALUES
(1, 1, 'Bhagyesh Bachhav', 19, 'O+', '8668962961', 'Ambernath', 'Male'),
(2, 2, 'Anjali Verma', 30, 'B+', '9988776651', 'Thane', 'Female'),
(3, 3, 'Manish Yadav', 45, 'O+', '9988776652', 'Pune', 'Male'),
(4, 4, 'Kavita Rao', 35, 'AB+', '9988776653', 'Nashik', 'Female'),
(5, 5, 'Ritesh Kumar', 28, 'A-', '9988776654', 'Kalyan', 'Male'),
(6, 6, 'Swati Mishra', 40, 'B-', '9988776655', 'Nagpur', 'Female'),
(7, 7, 'Arjun Sane', 32, 'O-', '9988776656', 'Dombivli', 'Male'),
(8, 8, 'Meera Joshi', 29, 'AB-', '9988776657', 'Mumbai', 'Female'),
(9, 9, 'Nikhil Pawar', 50, 'A+', '9988776658', 'Thane', 'Male'),
(10, 10, 'Simran Kaur', 26, 'B+', '9988776659', 'Pune', 'Female');

create table if not exists blood_bank (
    bank_id int primary key auto_increment,
    bank_name varchar(100) not null,
    address varchar(200),
    city varchar(50),
    state varchar(50),
    phone varchar(15),
    email varchar(100) unique
);

INSERT INTO blood_bank
(bank_id, bank_name, address, city, state, phone, email)
VALUES
(1, 'Life Care Blood Bank', 'MG Road', 'Mumbai', 'Maharashtra', '9876543210', 'lifecare@gmail.com'),
(2, 'Red Cross Blood Bank', 'FC Road', 'Pune', 'Maharashtra', '9876543211', 'redcross@gmail.com'),
(3, 'City Blood Bank', 'Andheri', 'Mumbai', 'Maharashtra', '9876543212', 'cityblood@gmail.com'),
(4, 'Hope Blood Bank', 'Baner Road', 'Pune', 'Maharashtra', '9876543213', 'hope@gmail.com'),
(5, 'Care Blood Bank', 'Thane West', 'Thane', 'Maharashtra', '9876543214', 'care@gmail.com'),
(6, 'National Blood Bank', 'Dadar', 'Mumbai', 'Maharashtra', '9876543215', 'national@gmail.com'),
(7, 'Unity Blood Bank', 'Nashik Road', 'Nashik', 'Maharashtra', '9876543216', 'unity@gmail.com'),
(8, 'Global Blood Bank', 'Camp Area', 'Pune', 'Maharashtra', '9876543217', 'global@gmail.com'),
(9, 'Safe Life Blood Bank', 'Kolhapur Road', 'Kolhapur', 'Maharashtra', '9876543218', 'safelife@gmail.com'),
(10, 'Sunrise Blood Bank', 'Nagpur Road', 'Nagpur', 'Maharashtra', '9876543219', 'sunrise@gmail.com');

create table if not exists blood_stock (
    stock_id int primary key auto_increment,
    bank_id int,
    blood_group varchar(5) not null,
    component_type varchar(50),
    units_available int default 0,
    collection_date date,
    expiry_date date,
    foreign key (bank_id) references blood_bank(bank_id)
);

INSERT INTO blood_stock
(stock_id, bank_id, blood_group, component_type,
 units_available, collection_date, expiry_date)
VALUES
(1, 1, 'A+', 'Whole Blood', 20, '2026-11-01', '2026-12-13'),
(2, 2, 'B+', 'Plasma', 15, '2026-11-02', '2027-11-02'),
(3, 3, 'O+', 'Platelets', 10, '2026-11-03', '2026-11-08'),
(4, 4, 'AB+', 'Whole Blood', 25, '2026-11-04', '2026-12-16'),
(5, 5, 'A-', 'Plasma', 12, '2026-11-05', '2027-11-05'),
(6, 6, 'B-', 'Platelets', 18, '2026-11-06', '2026-11-11'),
(7, 7, 'O-', 'Whole Blood', 30, '2026-11-07', '2026-12-19'),
(8, 8, 'AB-', 'Plasma', 14, '2026-11-08', '2027-11-08'),
(9, 9, 'A+', 'Platelets', 22, '2026-11-09', '2026-11-14'),
(10, 10, 'O+', 'Whole Blood', 16, '2026-11-10', '2026-12-22');

create table if not exists blood_donation(
donation_id int primary key auto_increment,
donor_id int ,
bank_id int ,
donation_date date not null,
blood_group varchar(3) not null,
quantity int check (quantity<350),
hemoglobin_level int not null,
donation_status set('pending','done'),
foreign key(donor_id) 
references donor (donor_id),
foreign key(bank_id) 
references blood_bank (bank_id)
);

INSERT INTO blood_donation
(donor_id, bank_id, donation_date, blood_group, quantity, hemoglobin_level, donation_status)
VALUES
(1, 1, '2026-01-10', 'A+', 250, 14, 'done'),
(2, 2, '2026-01-12', 'B+', 300, 13, 'done'),
(3, 1, '2026-01-15', 'O+', 200, 15, 'pending'),
(4, 3, '2026-01-18', 'AB+', 250, 14, 'done'),
(5, 2, '2026-01-20', 'A-', 300, 12, 'done'),
(6, 3, '2026-01-22', 'O-', 250, 13, 'pending'),
(7, 1, '2026-01-25', 'B-', 200, 14, 'done'),
(8, 2, '2026-01-28', 'AB+', 300, 15, 'done'),
(9, 3, '2026-02-01', 'A+', 250, 13, 'pending'),
(10, 1, '2026-02-05', 'O+', 200, 14, 'done');

CREATE TABLE IF NOT EXISTS blood_request (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    recipient_id INT,
    hospital_id INT,
    blood_group ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-'),
    request_date DATE NOT NULL,
    priority ENUM('High','Low'),
    request_status ENUM('Pending','Done'),
    FOREIGN KEY (recipient_id)
        REFERENCES recipient(recipient_id),
    FOREIGN KEY (hospital_id)
        REFERENCES hospital(hospital_id)
);

INSERT INTO blood_request
(recipient_id, hospital_id, blood_group, request_date, priority, request_status)
VALUES
(1, 1, 'A+', '2026-02-01', 'High', 'Pending'),
(2, 2, 'B+', '2026-02-02', 'Low', 'Done'),
(3, 3, 'O+', '2026-02-03', 'High', 'Done'),
(4, 1, 'AB+', '2026-02-04', 'Low', 'Pending'),
(5, 2, 'A-', '2026-02-05', 'High', 'Done'),
(6, 3, 'O-', '2026-02-06', 'Low', 'Pending'),
(7, 1, 'B-', '2026-02-07', 'High', 'Done'),
(8, 2, 'AB-', '2026-02-08', 'Low', 'Pending'),
(9, 3, 'A+', '2026-02-09', 'High', 'Done'),
(10, 1, 'O+', '2026-02-10', 'Low', 'Pending');

CREATE TABLE IF NOT EXISTS blood_transaction (
    transaction_id INT PRIMARY KEY AUTO_INCREMENT,
    request_id INT,
    stock_id INT,
    transaction_date DATE NOT NULL,
    units_issued INT NOT NULL,
    transaction_type ENUM('Donation','Issue','Transfer','Return','Discard'),
    status ENUM('Pending','Completed'),
    FOREIGN KEY (request_id)
        REFERENCES blood_request(request_id),
    FOREIGN KEY (stock_id)
        REFERENCES blood_stock(stock_id)
);

INSERT INTO blood_transaction
(transaction_id, request_id, stock_id, transaction_date,
 units_issued, transaction_type, status)
VALUES
(1, 1, 1, '2026-03-31', 2, 'Donation', 'Completed'),
(2, 2, 2, '2026-08-11', 1, 'Donation', 'Completed'),
(3, 3, 3, '2025-03-01', 3, 'Issue', 'Pending'),
(4, 4, 4, '2024-02-21', 4, 'Return', 'Completed'),
(5, 5, 5, '2023-07-31', 5, 'Transfer', 'Pending'),
(6, 6, 6, '2025-06-15', 1, 'Return', 'Completed'),
(7, 7, 7, '2022-09-16', 2, 'Transfer', 'Completed'),
(8, 8, 8, '2025-04-30', 3, 'Issue', 'Pending'),
(9, 9, 9, '2025-04-23', 3, 'Donation', 'Completed'),
(10, 10, 10, '2025-01-15', 4, 'Discard', 'Pending'),
(11, 1, 5, '2026-02-14', 5, 'Issue', 'Completed');

create table if not exists doctor (
     doctor_id int primary key auto_increment,
     doctor_name varchar(100) not null,
     specilization varchar(100) not null default 'general',
     hospital_id int,
     phone varchar(10) not null unique,
     email varchar(100) not null unique,
     experience int not null default 0,
     licence_number varchar(50) not null unique,
     constraint fk_doctor_hospital foreign key (hospital_id) references hospital(hospital_id),
     constraint chk_doctor_phone check (length(phone) = 10),
     constraint chk_doctor_exp check (experience >=0)
);

INSERT INTO doctor
(doctor_name, specilization, hospital_id, phone, email, experience, licence_number)
VALUES
('Dr. Rajesh Mehta',   'Cardiology',    1, '9876501001', 'rajesh.mehta@example.com',   15, 'MH-LIC-1001'),
('Dr. Sneha Kulkarni', 'Pediatrics',    2, '9876501002', 'sneha.kulkarni@example.com',  8, 'MH-LIC-1002'),
('Dr. Amit Deshmukh',  'Orthopedics',   3, '9876501003', 'amit.deshmukh@example.com',  12, 'MH-LIC-1003'),
('Dr. Priya Nair',     'Neurology',     4, '9876501004', 'priya.nair@example.com',     10, 'MH-LIC-1004'),
('Dr. Suresh Patil',   'General',       5, '9876501005', 'suresh.patil@example.com',    5, 'MH-LIC-1005'),
('Dr. Anjali Sharma',  'Gynecology',    6, '9876501006', 'anjali.sharma@example.com',  14, 'MH-LIC-1006'),
('Dr. Vikram Joshi',   'Dermatology',   7, '9876501007', 'vikram.joshi@example.com',   7, 'MH-LIC-1007'),
('Dr. Kavita Rao',     'Hematology',    8, '9876501008', 'kavita.rao@example.com',     9, 'MH-LIC-1008'),
('Dr. Rohan Gupta',    'ENT',           9, '9876501009', 'rohan.gupta@example.com',    6, 'MH-LIC-1009'),
('Dr. Meera Iyer',     'Oncology',     10, '9876501010', 'meera.iyer@example.com',    18, 'MH-LIC-1010');

create table if not exists staff (
    staff_id int primary key auto_increment,
    staff_name varchar(100) not null,
    gender varchar(10) not null,
    phone varchar(10) not null unique,
    email varchar(100) not null unique,
    address varchar(255) not null,
    role varchar(50) not null default 'helper',
    salary decimal(10, 2) not null default 15000.00,
    constraint chk_staff_gender check (gender in ('male', 'female', 'other')),
    constraint chk_staff_phone check (length(phone) = 10),
    constraint chk_staff_salary check (salary > 0)
);

INSERT INTO staff (staff_name, gender, phone, email, address, role, salary) VALUES
('Ramesh Yadav',   'Male',   '9123401001', 'ramesh.yadav@example.com',   'Vashi, Navi Mumbai',     'Helper',        15000.00),
('Sunita Pawar',   'Female', '9123401002', 'sunita.pawar@example.com',   'Nerul, Navi Mumbai',     'Nurse',         28000.00),
('Mahesh Jadhav',  'Male',   '9123401003', 'mahesh.jadhav@example.com',  'Kharghar, Navi Mumbai',  'Ward Boy',      16000.00),
('Pooja Singh',    'Female', '9123401004', 'pooja.singh@example.com',    'Belapur, Navi Mumbai',   'Receptionist',  22000.00),
('Anil Shinde',    'Male',   '9123401005', 'anil.shinde@example.com',    'Panvel, Navi Mumbai',    'Technician',    25000.00),
('Rekha More',     'Female', '9123401006', 'rekha.more@example.com',     'Airoli, Navi Mumbai',    'Nurse',         27000.00),
('Deepak Chavan',  'Male',   '9123401007', 'deepak.chavan@example.com',  'Sanpada, Navi Mumbai',   'Security',      18000.00),
('Nisha Verma',    'Female', '9123401008', 'nisha.verma@example.com',    'Ghansoli, Navi Mumbai',  'Lab Assistant', 24000.00),
('Sanjay Kamble',  'Male',   '9123401009', 'sanjay.kamble@example.com',  'Turbhe, Navi Mumbai',    'Driver',        20000.00),
('Lata Bhosale',   'Female', '9123401010', 'lata.bhosale@example.com',   'Koparkhairane, Navi Mumbai', 'Helper',    15000.00);

create table if not exists blood_test (
   test_id int primary key auto_increment,
   donation_id int,
   donor_id int,
   blood_group varchar(5) NOT NULL,
   HIV_result varchar(20) NOT NULL,
   Hepatitis_result varchar(20) NOT NULL,
   malaria_result varchar(20) NOT NULL,
   test_date DATE NOT NULL,
   FOREIGN KEY (donation_id) REFERENCES blood_donation(donation_id),
   FOREIGN KEY (donor_id) REFERENCES donor(donor_id)
);

INSERT INTO blood_test
(donation_id, donor_id, blood_group, HIV_result,
 Hepatitis_result, malaria_result, test_date)
VALUES
(1, 1, 'A+',  'Negative', 'Negative', 'Negative', '2026-10-01'),
(2, 2, 'B+',  'Negative', 'Negative', 'Negative', '2026-10-03'),
(3, 3, 'O+',  'Negative', 'Negative', 'Negative', '2026-10-05'),
(4, 4, 'AB+', 'Negative', 'Negative', 'Negative', '2026-10-07'),
(5, 5, 'A-',  'Negative', 'Negative', 'Negative', '2026-10-10'),
(6, 6, 'O-',  'Negative', 'Positive', 'Negative', '2026-10-12'),
(7, 7, 'B-',  'Negative', 'Negative', 'Negative', '2026-10-15'),
(8, 8, 'AB+', 'Negative', 'Negative', 'Positive', '2026-10-18'),
(9, 9, 'A+',  'Negative', 'Negative', 'Negative', '2026-10-20'),
(10, 10, 'O+', 'Negative', 'Negative', 'Negative', '2026-10-25');

create table if not exists appointment (
   appointment_id int primary key auto_increment,
   donor_id int,
   bank_id int,
   appointment_date DATE NOT NULL,
   appointment_time TIME NOT NULL,
   purpose varchar(100) NOT NULL,
   appointment_status varchar(30) NOT NULL,
   remarks varchar(255),
   FOREIGN KEY (donor_id) REFERENCES donor(donor_id),
   FOREIGN KEY (bank_id) REFERENCES blood_bank(bank_id)
);

INSERT INTO appointment
(donor_id, bank_id, appointment_date, appointment_time,
 purpose, appointment_status, remarks)
VALUES
(1, 1, '2026-12-01', '09:00:00', 'Blood Donation', 'Scheduled', 'First time donor'),
(2, 2, '2026-12-02', '09:30:00', 'Blood Donation', 'Scheduled', NULL),
(3, 3, '2026-12-03', '10:00:00', 'Health Checkup', 'Scheduled', 'Bring ID proof'),
(4, 4, '2026-12-04', '10:30:00', 'Blood Donation', 'Completed', 'Donated 350 ml'),
(5, 5, '2026-12-05', '11:00:00', 'Platelet Donation', 'Scheduled', NULL),
(6, 6, '2026-12-06', '11:30:00', 'Blood Donation', 'Cancelled', 'Donor unwell'),
(7, 7, '2026-12-07', '12:00:00', 'Plasma Donation', 'Scheduled', 'Fasting not required'),
(8, 8, '2026-12-08', '14:00:00', 'Blood Donation', 'Scheduled', NULL),
(9, 9, '2026-12-09', '15:00:00', 'Health Checkup', 'Completed', 'All vitals normal'),
(10, 10, '2026-12-10', '16:00:00', 'Blood Donation', 'Scheduled', 'Regular donor');

drop procedure if exists GetDonorsByBloodGroup;
delimiter $$
create procedure GetDonorsByBloodGroup(in blood_group1 ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-'))
begin
	select * from blood_request
	where blood_group1 = blood_group;
end $$
delimiter ;

drop procedure if exists GetDonationsByDonor;
delimiter $$
create procedure GetDonationsByDonor(in id int)
begin
	select * from blood_donation
	where donor_id = id;
end $$
delimiter ;

drop procedure if exists GetRecipientsByHospital;
delimiter $$
create procedure GetRecipientsByHospital(in id int)
begin
	select * from recipient
	where hospital_id = id;
end $$
delimiter ;

drop procedure if exists GetAvailableStockByBank;
delimiter $$
create procedure GetAvailableStockByBank(in id int)
begin
	select bank_id, blood_group, units_available from blood_stock
	where bank_id = id;
end $$
delimiter ;

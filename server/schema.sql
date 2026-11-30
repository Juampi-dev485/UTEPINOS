-- Ejecutar el archivo completo en MySQL Workbench (MySQL 8.0.16 o posterior).

CREATE DATABASE IF NOT EXISTS ecosistema_utp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE ecosistema_utp;

CREATE TABLE IF NOT EXISTS transaction_guard (
  id INT PRIMARY KEY
) ENGINE=InnoDB;
INSERT INTO transaction_guard (id) VALUES (1) ON DUPLICATE KEY UPDATE id=1;

CREATE TABLE IF NOT EXISTS campuses (
  id VARCHAR(32) PRIMARY KEY, name VARCHAR(180) UNIQUE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS careers (
  id VARCHAR(32) PRIMARY KEY, name VARCHAR(180) UNIQUE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(180) UNIQUE NOT NULL, name VARCHAR(180) NOT NULL, password VARCHAR(180) NOT NULL,
  role VARCHAR(180) NOT NULL CHECK(role IN ('student','teacher')), campus VARCHAR(32) NOT NULL,
  career VARCHAR(32) NOT NULL, cycle INT CHECK(cycle BETWEEN 1 AND 10),
  editor INT NOT NULL DEFAULT 0 CHECK(editor IN (0,1)), bio VARCHAR(800) NOT NULL DEFAULT '',
  FOREIGN KEY (campus) REFERENCES campuses(id),
  FOREIGN KEY (career) REFERENCES careers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  hash VARCHAR(64) PRIMARY KEY, user_id INT NOT NULL,
  expires BIGINT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS requests (
  id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, topic VARCHAR(180) NOT NULL,
  mode VARCHAR(180) NOT NULL CHECK(mode IN ('Virtual','Presencial')), details TEXT NOT NULL,
  created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tutorials (
  id INT AUTO_INCREMENT PRIMARY KEY, teacher INT NOT NULL, request_id INT UNIQUE,
  title VARCHAR(180) NOT NULL, campus VARCHAR(32) NOT NULL, career VARCHAR(32) NOT NULL,
  cycle INT NOT NULL CHECK(cycle BETWEEN 1 AND 10), mode VARCHAR(180) NOT NULL CHECK(mode IN ('Virtual','Presencial')),
  starts VARCHAR(25) NOT NULL, minutes INT NOT NULL CHECK(minutes IN (60,120,180)),
  capacity INT NOT NULL CHECK(capacity BETWEEN 8 AND 50), place VARCHAR(800) NOT NULL,
  status VARCHAR(180) NOT NULL DEFAULT 'Abierta' CHECK(status IN ('Abierta','Confirmada','Realizada','Cancelada')),
  FOREIGN KEY (teacher) REFERENCES users(id),
  FOREIGN KEY (request_id) REFERENCES requests(id),
  FOREIGN KEY (campus) REFERENCES campuses(id),
  FOREIGN KEY (career) REFERENCES careers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tutorial_enrollments (
  tutorial INT NOT NULL, student INT NOT NULL,
  PRIMARY KEY(tutorial,student),
  FOREIGN KEY (tutorial) REFERENCES tutorials(id),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS channels (
  id VARCHAR(32) PRIMARY KEY, name VARCHAR(180) NOT NULL, audience VARCHAR(180) NOT NULL CHECK(audience IN ('all','student','teacher')),
  description TEXT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY, author INT NOT NULL, channel VARCHAR(32),
  recipient INT, body TEXT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK((channel IS NULL) != (recipient IS NULL)),
  FOREIGN KEY (author) REFERENCES users(id),
  FOREIGN KEY (channel) REFERENCES channels(id),
  FOREIGN KEY (recipient) REFERENCES users(id),
  INDEX messages_by_channel (channel,id),
  INDEX messages_by_author (author,recipient,id),
  INDEX messages_by_recipient (recipient,author,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS resources (
  id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(180) NOT NULL, description TEXT NOT NULL, kind VARCHAR(64) NOT NULL,
  career VARCHAR(32) NOT NULL, cost INT NOT NULL CHECK(cost >= 0),
  file_name VARCHAR(180) UNIQUE NOT NULL,
  FOREIGN KEY (career) REFERENCES careers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS resource_access (
  student INT NOT NULL, resource INT NOT NULL,
  PRIMARY KEY(student,resource),
  FOREIGN KEY (student) REFERENCES users(id),
  FOREIGN KEY (resource) REFERENCES resources(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ledger (
  id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, delta INT NOT NULL CHECK(delta != 0),
  reason VARCHAR(180) NOT NULL, ref VARCHAR(180) NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE(student,ref),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS grades (
  id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, teacher INT NOT NULL,
  term VARCHAR(6) NOT NULL, course VARCHAR(120) NOT NULL,
  kind VARCHAR(64) NOT NULL CHECK(kind IN ('Parcial','Final')), score DOUBLE NOT NULL CHECK(score BETWEEN 0 AND 20),
  credits INT NOT NULL CHECK(credits BETWEEN 1 AND 10), UNIQUE(student,term,course,kind),
  FOREIGN KEY (student) REFERENCES users(id),
  FOREIGN KEY (teacher) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cohort_closures (
  campus VARCHAR(32) NOT NULL, career VARCHAR(32) NOT NULL,
  cycle INT NOT NULL, term VARCHAR(6) NOT NULL, teacher INT NOT NULL,
  created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()), PRIMARY KEY(campus,career,cycle,term),
  FOREIGN KEY (campus) REFERENCES campuses(id),
  FOREIGN KEY (career) REFERENCES careers(id),
  FOREIGN KEY (teacher) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS benefits (
  id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(180) NOT NULL, partner VARCHAR(180) NOT NULL, description TEXT NOT NULL,
  cost INT NOT NULL CHECK(cost >= 0), top_only INT NOT NULL CHECK(top_only IN (0,1))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS redemptions (
  student INT NOT NULL, benefit INT NOT NULL,
  code VARCHAR(180) NOT NULL UNIQUE, PRIMARY KEY(student,benefit),
  FOREIGN KEY (student) REFERENCES users(id),
  FOREIGN KEY (benefit) REFERENCES benefits(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS articles (
  id INT AUTO_INCREMENT PRIMARY KEY, author INT NOT NULL, title VARCHAR(180) NOT NULL,
  kind VARCHAR(64) NOT NULL CHECK(kind IN ('Noticia','Evento','Oportunidad','Promoción','Empleo')),
  body TEXT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (author) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS article_views (
  article INT NOT NULL, reader INT NOT NULL,
  PRIMARY KEY(article,reader),
  FOREIGN KEY (article) REFERENCES articles(id),
  FOREIGN KEY (reader) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ratings (
  article INT NOT NULL, reader INT NOT NULL,
  score INT NOT NULL CHECK(score BETWEEN 1 AND 5), PRIMARY KEY(article,reader),
  FOREIGN KEY (article) REFERENCES articles(id),
  FOREIGN KEY (reader) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, title VARCHAR(180) NOT NULL,
  kind VARCHAR(64) NOT NULL CHECK(kind IN ('Proyecto','Emprendimiento')), body TEXT NOT NULL, url VARCHAR(800) NOT NULL,
  created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS article_projects (
  article INT PRIMARY KEY, project INT NOT NULL,
  FOREIGN KEY (article) REFERENCES articles(id),
  FOREIGN KEY (project) REFERENCES projects(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS portfolio (
  id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, kind VARCHAR(64) NOT NULL,
  title VARCHAR(180) NOT NULL, body TEXT NOT NULL,
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS workshops (
  id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(180) NOT NULL, campus VARCHAR(32) NOT NULL,
  state VARCHAR(180) NOT NULL CHECK(state IN ('Activo','Propuesto')), gym_access INT NOT NULL CHECK(gym_access IN (0,1)),
  capacity INT NOT NULL CHECK(capacity > 0),
  FOREIGN KEY (campus) REFERENCES campuses(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS workshop_members (
  workshop INT NOT NULL, student INT NOT NULL,
  state VARCHAR(180) NOT NULL CHECK(state IN ('Pendiente','Aprobada')), PRIMARY KEY(workshop,student),
  FOREIGN KEY (workshop) REFERENCES workshops(id),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS athletes (
  student INT PRIMARY KEY, teacher INT NOT NULL,
  FOREIGN KEY (student) REFERENCES users(id),
  FOREIGN KEY (teacher) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gym_slots (
  id INT AUTO_INCREMENT PRIMARY KEY, campus VARCHAR(32) NOT NULL, starts VARCHAR(25) NOT NULL,
  focus VARCHAR(180) NOT NULL, capacity INT NOT NULL CHECK(capacity > 0),
  FOREIGN KEY (campus) REFERENCES campuses(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS gym_bookings (
  slot INT NOT NULL, student INT NOT NULL,
  PRIMARY KEY(slot,student),
  FOREIGN KEY (slot) REFERENCES gym_slots(id),
  FOREIGN KEY (student) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS applications (
  id INT AUTO_INCREMENT PRIMARY KEY, article INT NOT NULL, applicant INT NOT NULL,
  body TEXT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE(article,applicant),
  FOREIGN KEY (article) REFERENCES articles(id),
  FOREIGN KEY (applicant) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY, teacher INT NOT NULL, title VARCHAR(180) NOT NULL,
  result TEXT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (teacher) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pilot_updates (version_id INT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS course_catalog (
 id INT AUTO_INCREMENT PRIMARY KEY, career VARCHAR(32) NOT NULL, cycle INT NOT NULL,
 title VARCHAR(120) NOT NULL, credits INT NOT NULL CHECK(credits BETWEEN 1 AND 10),
 UNIQUE(career,cycle,title), FOREIGN KEY(career) REFERENCES careers(id)
);
CREATE TABLE IF NOT EXISTS registrations (
 student INT NOT NULL, term VARCHAR(6) NOT NULL, course_id INT NOT NULL,
 PRIMARY KEY(student,term,course_id), FOREIGN KEY(student) REFERENCES users(id),
 FOREIGN KEY(course_id) REFERENCES course_catalog(id)
);
CREATE TABLE IF NOT EXISTS academic_sources (
 id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(220) NOT NULL, kind VARCHAR(64) NOT NULL,
 career VARCHAR(32) NOT NULL, citation VARCHAR(500) NOT NULL, url VARCHAR(600) NOT NULL,
 FOREIGN KEY(career) REFERENCES careers(id)
);
CREATE TABLE IF NOT EXISTS application_decisions (
 application_id INT PRIMARY KEY, reviewer INT NOT NULL, outcome ENUM('Seleccionada','Descartada') NOT NULL,
 feedback VARCHAR(600) NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
 FOREIGN KEY(application_id) REFERENCES applications(id), FOREIGN KEY(reviewer) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS sport_scholarships (
 article INT PRIMARY KEY, award_tokens INT NOT NULL CHECK(award_tokens>=0), FOREIGN KEY(article) REFERENCES articles(id)
);
CREATE TABLE IF NOT EXISTS campus_managers (
 user_id INT PRIMARY KEY, FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS sport_results (
 id INT AUTO_INCREMENT PRIMARY KEY, student INT NOT NULL, teacher INT NOT NULL, discipline VARCHAR(100) NOT NULL,
 metric VARCHAR(100) NOT NULL, amount DECIMAL(10,2) NOT NULL, unit VARCHAR(30) NOT NULL,
 created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()), FOREIGN KEY(student) REFERENCES users(id), FOREIGN KEY(teacher) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS used_vouchers (
 code VARCHAR(180) PRIMARY KEY, manager INT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
 FOREIGN KEY(code) REFERENCES redemptions(code), FOREIGN KEY(manager) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS review_notes (
 review_id INT PRIMARY KEY, feedback VARCHAR(1000) NOT NULL, FOREIGN KEY(review_id) REFERENCES reviews(id)
);
CREATE TABLE IF NOT EXISTS request_times (
 request_id INT PRIMARY KEY, starts VARCHAR(25) NOT NULL, FOREIGN KEY(request_id) REFERENCES requests(id)
);
CREATE TABLE IF NOT EXISTS tutorial_payments (
 tutorial INT NOT NULL, student INT NOT NULL, manager INT NOT NULL, reference_code VARCHAR(100) UNIQUE NOT NULL,
 cents INT NOT NULL CHECK(cents>0), created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
 PRIMARY KEY(tutorial,student), FOREIGN KEY(tutorial,student) REFERENCES tutorial_enrollments(tutorial,student),
 FOREIGN KEY(manager) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS gym_attendance (
 slot INT NOT NULL, student INT NOT NULL, manager INT NOT NULL, created DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
 PRIMARY KEY(slot,student), FOREIGN KEY(slot,student) REFERENCES gym_bookings(slot,student), FOREIGN KEY(manager) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS cohort_results (
 student INT NOT NULL, campus VARCHAR(32) NOT NULL, career VARCHAR(32) NOT NULL, cycle INT NOT NULL, term VARCHAR(6) NOT NULL,
 average DOUBLE NOT NULL, courses INT NOT NULL, tokens INT NOT NULL, PRIMARY KEY(student,campus,career,cycle,term),
 FOREIGN KEY(student) REFERENCES users(id), FOREIGN KEY(campus,career,cycle,term) REFERENCES cohort_closures(campus,career,cycle,term)
);
CREATE TABLE IF NOT EXISTS benefit_limits (
 benefit INT PRIMARY KEY, expires DATE, quota INT CHECK(quota>0), FOREIGN KEY(benefit) REFERENCES benefits(id)
);

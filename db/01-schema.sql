-- EasyParking schema (MySQL 8).
-- Changes from the 2021 coursework version:
--   * User.Pass (plaintext) -> User.PasswordHash (bcrypt)
--   * Reserva.IsNotificado added (used by the app but missing from the old script)
--   * Review.Comentario widened to 255; duplicate Parque foreign key removed
--   * utf8mb4 everywhere

SET NAMES utf8mb4;

CREATE TABLE Horario (
  HorarioID  INT NOT NULL AUTO_INCREMENT,
  HoraInicio TIME NOT NULL,
  HoraFim    TIME NOT NULL,
  DiaInicio  VARCHAR(45) NOT NULL,
  DiaFim     VARCHAR(45) NOT NULL,
  PRIMARY KEY (HorarioID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Preco (
  PrecoID     INT NOT NULL AUTO_INCREMENT,
  Minimo      DECIMAL(6,2) NOT NULL,
  Hora1       DECIMAL(6,2) NOT NULL,
  Hora2       DECIMAL(6,2) NOT NULL,
  Hora3       DECIMAL(6,2) NOT NULL,
  Hora4       DECIMAL(6,2) NOT NULL,
  PrecoDiario DECIMAL(6,2) NOT NULL,
  Reserva     DECIMAL(6,2) DEFAULT NULL,
  PRIMARY KEY (PrecoID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Parque (
  ParqueID            INT NOT NULL AUTO_INCREMENT,
  Nome                VARCHAR(45) NOT NULL,
  Descricao           VARCHAR(120) NOT NULL,
  LugaresDisponiveis  INT NOT NULL,
  LugaresTotal        INT NOT NULL,
  LugaresPrioritarios INT NOT NULL,
  Latitude            DOUBLE NOT NULL,
  Longitude           DOUBLE NOT NULL,
  Tipologia           VARCHAR(45) NOT NULL,
  Preco_ID            INT NOT NULL,
  Horario_ID          INT NOT NULL,
  PRIMARY KEY (ParqueID),
  CONSTRAINT Parque_Preco   FOREIGN KEY (Preco_ID)   REFERENCES Preco (PrecoID),
  CONSTRAINT Parque_Horario FOREIGN KEY (Horario_ID) REFERENCES Horario (HorarioID),
  CONSTRAINT Parque_Lugares CHECK (LugaresDisponiveis BETWEEN 0 AND LugaresTotal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `User` (
  UserID       INT NOT NULL AUTO_INCREMENT,
  Username     VARCHAR(45) NOT NULL,
  PasswordHash VARCHAR(255) NOT NULL,
  Nome         VARCHAR(45) NOT NULL,
  PRIMARY KEY (UserID),
  UNIQUE KEY Username_UNIQUE (Username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ReservaEstado (
  REID   INT NOT NULL,
  Estado VARCHAR(30) NOT NULL,
  PRIMARY KEY (REID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Reserva (
  ReservaID    INT NOT NULL AUTO_INCREMENT,
  Codigo       VARCHAR(45) NOT NULL,
  DiaReserva   DATE NOT NULL,
  User_ID      INT NOT NULL,
  Parque_ID    INT NOT NULL,
  DataHora     TIMESTAMP NULL DEFAULT NULL,
  RE_ID        INT NOT NULL DEFAULT 5,
  IsNotificado TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (ReservaID),
  UNIQUE KEY Codigo_UNIQUE (Codigo),
  KEY Reserva_Dia_Estado (DiaReserva, RE_ID),
  CONSTRAINT Reserva_Parque        FOREIGN KEY (Parque_ID) REFERENCES Parque (ParqueID),
  CONSTRAINT Reserva_User          FOREIGN KEY (User_ID)   REFERENCES `User` (UserID),
  CONSTRAINT Reserva_ReservaEstado FOREIGN KEY (RE_ID)     REFERENCES ReservaEstado (REID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE Review (
  ReviewID      INT NOT NULL AUTO_INCREMENT,
  Comentario    VARCHAR(255) DEFAULT NULL,
  Classificacao TINYINT NOT NULL,
  Parque_ID     INT NOT NULL,
  User_ID       INT NOT NULL,
  PRIMARY KEY (ReviewID),
  CONSTRAINT Review_Parque FOREIGN KEY (Parque_ID) REFERENCES Parque (ParqueID),
  CONSTRAINT Review_User   FOREIGN KEY (User_ID)   REFERENCES `User` (UserID),
  CONSTRAINT Review_Classificacao CHECK (Classificacao BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

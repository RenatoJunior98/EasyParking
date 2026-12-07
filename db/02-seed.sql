-- Demo data: real EMEL car parks in Lisbon (2021 prices) and fictional users.
-- Every seeded account's password is: demo1234 (bcrypt, cost 12).

SET NAMES utf8mb4;

INSERT INTO Horario (HorarioID, HoraInicio, HoraFim, DiaInicio, DiaFim) VALUES
(1, '00:00:00', '00:00:00', 'Segunda-feira', 'Domingo');

INSERT INTO Preco (PrecoID, Minimo, Hora1, Hora2, Hora3, Hora4, PrecoDiario, Reserva) VALUES
(1, 0.4, 1, 1.8, 2.6, 3.4, 19.4, 0.6),
(2, 0.3, 1.2, 2.4, 3.6, 4.8, 10, 0.3),
(3, 0.5, 1.2, 2.4, 3.6, 4.8, 10, 0.3),
(4, 0.5, 1.45, 2.9, 4.7, 6.65, 13.05, 0.4),
(5, 0.5, 1.5, 3, 4.5, 6, 25, 0.75),
(6, 0.5, 1.45, 2.95, 4.8, 6.8, 20, 0.6);

INSERT INTO Parque (ParqueID, Nome, Descricao, LugaresDisponiveis, LugaresTotal, LugaresPrioritarios, Latitude, Longitude, Tipologia, Preco_ID, Horario_ID) VALUES
(1, 'Santos- Rio', 'Rua da Cintura Porto de Lisboa', 209, 210, 2, 38.706138, -9.151017, 'Superfície', 1, 1),
(2, 'Dom Luis I', 'Rua Dom Luís I Nº 42', 158, 158, 2, 38.707681, -9.15221, 'Superfície', 2, 1),
(3, 'Alcântara', 'Rua das Fontainhas, 13-45', 186, 202, 4, 38.706007, -9.175066, 'Superfície', 3, 1),
(4, 'Calçada do Combro', 'Entre Calçada do Combro nº 93 e Travessa André Valente nº 7', 248, 248, 4, 38.711188, -9.147541, 'Estrutura', 4, 1),
(7, 'Campo das Cebolas', 'Rua da Alfândega', 196, 205, 4, 38.70888, -9.131141, 'Estrutura', 5, 1),
(8, 'Chão do Loureiro', 'Entre Largo da Atafona e Calçada Marquês de Tancos', 192, 192, 6, 38.712416, -9.135017, 'Estrutura', 5, 1),
(9, 'Alto dos Moinhos', 'Rua João Chagas, nº 3 - Urb. A.Moinhos', 269, 279, 7, 38.74784, -9.177575, 'Estrutura', 1, 1),
(10, 'Ameixoeira', 'Azinhaga da Cidade', 0, 501, 4, 38.779591, -9.158056, 'Superfície', 1, 1),
(11, 'Areeiro', 'Av.ª Almirante Gago Coutinho (junto ao Clube de Campismo de Lisboa)', 180, 180, 4, 38.744081, -9.132344, 'Superfície', 1, 1),
(12, 'Avenida Lusíada', 'Entre Largo da Revista Militar e a Rua Galileu Galilei', 92, 92, 3, 38.75214, -9.188309, 'Superfície', 1, 1),
(13, 'Belém', 'Rua de Belém, 124', 30, 76, 3, 38.69723, -9.203909, 'Superfície', 1, 1),
(14, 'Avenida de Pádua', 'Av. De Pádua, no acesso ao Cemitério dos Olivais', 248, 248, 3, 38.762998, -9.107515, 'Superfície', 1, 1),
(15, 'Campo de Ourique- Correia Teles', 'Rua Correia Teles 103', 245, 245, 4, 38.719168, -9.170647, 'Superfície, Estrutura', 1, 1),
(16, 'Campo Grande', 'Campo Grande em frente ao Caleidoscópio', 196, 196, 3, 38.757586, -9.155495, 'Superfície', 1, 1),
(17, 'Casal Vistoso', 'Rua João da Silva – Complexo Desportivo do Casal Vistoso', 256, 256, 4, 38.742375, -9.128965, 'Estrutura', 1, 1),
(18, 'Cidade Universitária', 'Rua Professor António Flores (junto ao ISCTE)', 620, 620, 5, 38.750596, -9.155042, 'Superfície', 1, 1),
(19, 'Colégio Militar', 'Pç. Cosme Damião, em frente ao Estádio da Luz', 415, 415, 9, 38.752172, -9.188327, 'Superfície', 1, 1),
(20, 'Combatentes', 'Av. Forças Armadas - Ramal de acesso à Av. Combatentes', 155, 155, 3, 38.745735, -9.162904, 'Superfície', 1, 1),
(21, 'Damasceno Monteiro', 'Rua Damasceno Monteiro, 2', 81, 81, 2, 38.718095, -9.130581, 'Superfície', 1, 1);

INSERT INTO ReservaEstado (REID, Estado) VALUES
(1, 'Por pagar'),
(2, 'Ativa'),
(3, 'Cancelada'),
(4, 'Utilizada'),
(5, 'Em espera');

INSERT INTO `User` (UserID, Username, PasswordHash, Nome) VALUES
(1, 'demo',   '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe', 'Conta Demo'),
(2, 'Mary',   '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe', 'Maria Santos'),
(3, 'PedroS', '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe', 'Pedro Silva'),
(4, 'Jonas',  '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe', 'João Oliveira'),
(5, 'RViana', '$2a$12$jzMlWbnA7Ms56ryf9C44euisWszMWvNoK.2oO9gF419zNn5sqjSYe', 'Ruben Viana');

-- Dates are relative to today so the demo always has history, an active reservation and a pending one.
INSERT INTO Reserva (Codigo, DiaReserva, User_ID, Parque_ID, DataHora, RE_ID) VALUES
('K7PQ2MXR4', DATE_SUB(CURDATE(), INTERVAL 20 DAY), 1, 14, DATE_SUB(NOW(), INTERVAL 25 DAY), 4),
('W3HN8TZC6', DATE_SUB(CURDATE(), INTERVAL 10 DAY), 1, 7,  DATE_SUB(NOW(), INTERVAL 12 DAY), 3),
('B9FD4LUE2', DATE_ADD(CURDATE(), INTERVAL 3 DAY),  1, 3,  NOW(), 5),
('R5YJ6GVA8', DATE_ADD(CURDATE(), INTERVAL 7 DAY),  5, 9,  NOW(), 5);

INSERT INTO Review (Comentario, Classificacao, Parque_ID, User_ID) VALUES
('Ótimo parque!', 5, 1, 1),
('Pequena demora mas satisfatório', 3, 1, 2),
('Fila de entrada com demasiado tempo de espera', 2, 1, 3),
('Fácil de encontrar', 4, 1, 4),
('Gosto do parque, mas é caro', 4, 7, 1),
('Barato', 4, 3, 5),
('Pavimento gasto', 3, 16, 5),
('Ótimo parque', 4, 9, 5);

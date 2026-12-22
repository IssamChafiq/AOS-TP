-- Une base de donnees par service, sur le meme serveur postgres.
-- Ce script est execute au premier demarrage du conteneur.
CREATE DATABASE auth;
CREATE DATABASE armory;
CREATE DATABASE cart;
CREATE DATABASE inventory;
CREATE DATABASE payment;
CREATE DATABASE mission;

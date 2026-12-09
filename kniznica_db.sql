/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.14-MariaDB, for debian-linux-gnu (x86_64)
--
-- Host: localhost    Database: kniznica_db
-- ------------------------------------------------------
-- Server version	10.11.14-MariaDB-0ubuntu0.24.04.1

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `kniznica_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `kniznica_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci */;

USE `kniznica_db`;

--
-- Table structure for table `knihy`
--

DROP TABLE IF EXISTS `knihy`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `knihy` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nazov` varchar(180) NOT NULL,
  `autor` varchar(120) NOT NULL,
  `rok` int(11) NOT NULL,
  `cena` decimal(10,2) NOT NULL DEFAULT 0.00,
  `pocet_kusov` int(11) NOT NULL DEFAULT 3,
  `kategoria` varchar(50) NOT NULL DEFAULT 'Beletria',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `knihy`
--

LOCK TABLES `knihy` WRITE;
/*!40000 ALTER TABLE `knihy` DISABLE KEYS */;
INSERT INTO `knihy` VALUES (1,'Duna','Frank Herbert',1965,18.90,1,'Sci-Fi');
INSERT INTO `knihy` VALUES (2,'1984','George Orwell',1949,12.50,3,'Roman');
INSERT INTO `knihy` VALUES (3,'Hobit','J. R. R. Tolkien',1937,14.90,0,'Fantasy');
INSERT INTO `knihy` VALUES (4,'Maly princ','Antoine de Saint-Exupery',1943,9.90,5,'Rozpravka');
INSERT INTO `knihy` VALUES (5,'Zlociny a trest','Fiodor Michajlovic Dostojevskij',1866,15.50,0,'Roman');
INSERT INTO `knihy` VALUES (6,'Nadacia','Isaac Asimov',1951,13.90,2,'Sci-Fi');
INSERT INTO `knihy` VALUES (7,'Harry Potter a Kamen mudrcov','J. K. Rowlingova',1997,16.90,3,'Fantasy');
INSERT INTO `knihy` VALUES (8,'Sapiens','Yuval Noah Harari',2011,21.90,1,'Nauka');
/*!40000 ALTER TABLE `knihy` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pouzivatelia`
--

DROP TABLE IF EXISTS `pouzivatelia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `pouzivatelia` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `meno` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `heslo_hash` varchar(255) NOT NULL,
  `vytvoreny` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pouzivatelia`
--

LOCK TABLES `pouzivatelia` WRITE;
/*!40000 ALTER TABLE `pouzivatelia` DISABLE KEYS */;
INSERT INTO `pouzivatelia` VALUES (1,'Admin Kniznice','admin@kniznica.sk','$2b$10$qpl4fURlgkLWjoMa.FIfrOJ5CvY0.fnA09HRph6YuO1bcftnYQw5W','2026-12-06 20:25:34');
INSERT INTO `pouzivatelia` VALUES (2,'Jana Novakova','jana@kniznica.sk','$2b$10$XkoeduWuddNZgLGhiYbMDuY/wmNHfL5UFmPFSN3dyAB3xSMsnmMX6','2026-12-06 20:25:34');
INSERT INTO `pouzivatelia` VALUES (3,'Peter Horvath','peter@kniznica.sk','$2b$10$mH/d3UAcqQ4scvyxDFkU0enZpyTDDPvK02t6MppcT2ggr.na/MJI.','2026-12-06 20:25:34');
/*!40000 ALTER TABLE `pouzivatelia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vypozicky`
--

DROP TABLE IF EXISTS `vypozicky`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `vypozicky` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pouzivatel_id` int(11) NOT NULL,
  `kniha_id` int(11) NOT NULL,
  `datum_vypozicky` date NOT NULL,
  `vratena` tinyint(1) NOT NULL DEFAULT 0,
  `poznamka` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `kniha_id` (`kniha_id`),
  KEY `pouzivatel_id` (`pouzivatel_id`),
  CONSTRAINT `fk_vypozicky_kniha` FOREIGN KEY (`kniha_id`) REFERENCES `knihy` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_vypozicky_pouzivatel` FOREIGN KEY (`pouzivatel_id`) REFERENCES `pouzivatelia` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vypozicky`
--

LOCK TABLES `vypozicky` WRITE;
/*!40000 ALTER TABLE `vypozicky` DISABLE KEYS */;
INSERT INTO `vypozicky` VALUES (1,2,1,'2026-11-10',1,NULL);
INSERT INTO `vypozicky` VALUES (2,2,3,'2026-11-28',0,NULL);
INSERT INTO `vypozicky` VALUES (3,3,2,'2026-12-01',0,NULL);
INSERT INTO `vypozicky` VALUES (4,3,5,'2026-12-02',0,NULL);
INSERT INTO `vypozicky` VALUES (5,1,1,'2026-12-03',0,NULL);
INSERT INTO `vypozicky` VALUES (7,1,1,'2026-11-10',0,'Predlzena vypozicka');
INSERT INTO `vypozicky` VALUES (8,1,2,'2026-11-15',1,NULL);
INSERT INTO `vypozicky` VALUES (9,1,3,'2026-11-22',0,'Poskodeny obal');
/*!40000 ALTER TABLE `vypozicky` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed

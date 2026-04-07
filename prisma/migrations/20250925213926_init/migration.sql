-- CreateTable
CREATE TABLE `ceasa` (
    `id_ceasa` INTEGER NOT NULL AUTO_INCREMENT,
    `estado` CHAR(2) NOT NULL,
    `cidade` VARCHAR(100) NOT NULL,
    `nome` VARCHAR(150) NOT NULL,
    `endereco` TEXT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id_ceasa`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `telefones_ceasa` (
    `id_telefone` INTEGER NOT NULL AUTO_INCREMENT,
    `telefone` VARCHAR(20) NOT NULL,
    `id_ceasa` INTEGER NOT NULL,

    PRIMARY KEY (`id_telefone`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `images_ceasa` (
    `id_imagem` INTEGER NOT NULL AUTO_INCREMENT,
    `path` VARCHAR(255) NOT NULL,
    `nome` VARCHAR(150) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `id_ceasa` INTEGER NOT NULL,

    PRIMARY KEY (`id_imagem`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feira` (
    `id_feira` INTEGER NOT NULL AUTO_INCREMENT,
    `data` DATE NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `id_ceasa` INTEGER NOT NULL,

    UNIQUE INDEX `feira_id_ceasa_data_key`(`id_ceasa`, `data`),
    PRIMARY KEY (`id_feira`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tabela` (
    `id_tabela` INTEGER NOT NULL AUTO_INCREMENT,
    `path` VARCHAR(255) NOT NULL,
    `data` DATE NOT NULL,
    `hash` VARCHAR(255) NOT NULL,
    `tabela_nome` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `id_feira` INTEGER NOT NULL,

    PRIMARY KEY (`id_tabela`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `produtos` (
    `id_produto` INTEGER NOT NULL AUTO_INCREMENT,
    `data` DATE NOT NULL,
    `produto_nome` VARCHAR(150) NULL,
    `tabela_nome` VARCHAR(150) NULL,
    `preco_minimo` DECIMAL(10, 2) NULL,
    `preco_medio` DECIMAL(10, 2) NULL,
    `preco_maximo` DECIMAL(10, 2) NULL,
    `situacao` VARCHAR(50) NULL,
    `procedencia` JSON NULL,
    `medida_unidade` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `id_feira` INTEGER NOT NULL,
    `id_tabela` INTEGER NOT NULL,
    `id_ceasa` INTEGER NOT NULL,

    PRIMARY KEY (`id_produto`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `config_ceasa` (
    `id_config_ceasa` INTEGER NOT NULL AUTO_INCREMENT,
    `tabelas` JSON NULL,
    `dias_scrap` VARCHAR(100) NOT NULL,
    `hora_scrap` TIME(0) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `id_ceasa` INTEGER NOT NULL,

    UNIQUE INDEX `config_ceasa_id_ceasa_key`(`id_ceasa`),
    PRIMARY KEY (`id_config_ceasa`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `telefones_ceasa` ADD CONSTRAINT `telefones_ceasa_id_ceasa_fkey` FOREIGN KEY (`id_ceasa`) REFERENCES `ceasa`(`id_ceasa`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `images_ceasa` ADD CONSTRAINT `images_ceasa_id_ceasa_fkey` FOREIGN KEY (`id_ceasa`) REFERENCES `ceasa`(`id_ceasa`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feira` ADD CONSTRAINT `feira_id_ceasa_fkey` FOREIGN KEY (`id_ceasa`) REFERENCES `ceasa`(`id_ceasa`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tabela` ADD CONSTRAINT `tabela_id_feira_fkey` FOREIGN KEY (`id_feira`) REFERENCES `feira`(`id_feira`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produtos` ADD CONSTRAINT `produtos_id_feira_fkey` FOREIGN KEY (`id_feira`) REFERENCES `feira`(`id_feira`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produtos` ADD CONSTRAINT `produtos_id_tabela_fkey` FOREIGN KEY (`id_tabela`) REFERENCES `tabela`(`id_tabela`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produtos` ADD CONSTRAINT `produtos_id_ceasa_fkey` FOREIGN KEY (`id_ceasa`) REFERENCES `ceasa`(`id_ceasa`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `config_ceasa` ADD CONSTRAINT `config_ceasa_id_ceasa_fkey` FOREIGN KEY (`id_ceasa`) REFERENCES `ceasa`(`id_ceasa`) ON DELETE CASCADE ON UPDATE CASCADE;

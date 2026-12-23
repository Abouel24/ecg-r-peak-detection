-------------------------------------------------------------------------------
-- Projet : Filtrage d'un signal ECG et detection des pics R
-- Module : FPGA, VHDL et Traitement de Signal Numerique (Master IISE S3)
-- Auteurs : Mohamed Azeddagh et Youssef Abouelmahassine
--
-- Filtre FIR passe-bande 5-15 Hz (bande utile du complexe QRS, principe de
-- Pan-Tompkins), 33 coefficients, fenetre de Hamming, fs = 360 Hz.
-- Coefficients quantifies en Q1.15 (generes par firwin, voir projet_ecg.py).
-- Entree/sortie : echantillons signes sur 16 bits (Q1.15).
-- Architecture : ligne a retard + arbre d'additionneurs, un echantillon
-- traite par front d'horloge lorsque data_valid = '1'.
-- NOTE : implementation proposee (conception), non testee sur carte FPGA.
-------------------------------------------------------------------------------
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity filtre_fir_ecg is
    generic (
        N_TAPS : integer := 33;
        DATA_W : integer := 16
    );
    port (
        clk        : in  std_logic;
        rst        : in  std_logic;                      -- reset synchrone
        data_in    : in  signed(DATA_W-1 downto 0);      -- echantillon ECG
        data_valid : in  std_logic;                      -- nouvel echantillon
        data_out   : out signed(DATA_W-1 downto 0);      -- echantillon filtre
        out_valid  : out std_logic
    );
end entity filtre_fir_ecg;

architecture rtl of filtre_fir_ecg is

    type coeff_array is array (0 to N_TAPS-1) of signed(DATA_W-1 downto 0);
    -- Coefficients Q1.15 (symetriques : phase lineaire)
    constant COEFF : coeff_array := (
        to_signed(-200,16), to_signed(-214,16), to_signed(-255,16),
        to_signed(-305,16), to_signed(-335,16), to_signed(-313,16),
        to_signed(-209,16), to_signed(   0,16), to_signed( 325,16),
        to_signed( 762,16), to_signed(1288,16), to_signed(1866,16),
        to_signed(2447,16), to_signed(2976,16), to_signed(3400,16),
        to_signed(3673,16), to_signed(3768,16), to_signed(3673,16),
        to_signed(3400,16), to_signed(2976,16), to_signed(2447,16),
        to_signed(1866,16), to_signed(1288,16), to_signed( 762,16),
        to_signed( 325,16), to_signed(   0,16), to_signed(-209,16),
        to_signed(-313,16), to_signed(-335,16), to_signed(-305,16),
        to_signed(-255,16), to_signed(-214,16), to_signed(-200,16));

    type delay_array is array (0 to N_TAPS-1) of signed(DATA_W-1 downto 0);
    signal delay_line : delay_array := (others => (others => '0'));
    signal acc        : signed(37 downto 0);  -- accumulateur elargi
    signal out_reg    : signed(DATA_W-1 downto 0) := (others => '0');
    signal valid_reg  : std_logic := '0';

begin

    process(clk)
        variable sum : signed(37 downto 0);
    begin
        if rising_edge(clk) then
            if rst = '1' then
                delay_line <= (others => (others => '0'));
                out_reg    <= (others => '0');
                valid_reg  <= '0';
            elsif data_valid = '1' then
                -- Ligne a retard : decalage des echantillons
                delay_line(0) <= data_in;
                for i in 1 to N_TAPS-1 loop
                    delay_line(i) <= delay_line(i-1);
                end loop;
                -- Produit-convolution : y[n] = somme h[k] * x[n-k]
                sum := resize(data_in * COEFF(0), 38);
                for i in 1 to N_TAPS-1 loop
                    sum := sum + resize(delay_line(i-1) * COEFF(i), 38);
                end loop;
                acc       <= sum;
                -- Retour en Q1.15 : decalage de 15 bits + saturation implicite
                out_reg   <= sum(30 downto 15);
                valid_reg <= '1';
            else
                valid_reg <= '0';
            end if;
        end if;
    end process;

    data_out  <= out_reg;
    out_valid <= valid_reg;

end architecture rtl;

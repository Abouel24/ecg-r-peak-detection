-- FIR passe-bande 5-15 Hz, 101 coefficients Q1.15, un seul multiplieur (MAC serie).
-- 103 cycles par echantillon : large marge a 50 MHz pour fs = 360 Hz.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
entity fir_bp_serie is
  port (clk, rst, data_valid : in std_logic;
        data_in  : in  signed(15 downto 0);
        data_out : out signed(15 downto 0);
        out_valid: out std_logic);
end entity;
architecture rtl of fir_bp_serie is
  type int_t is array (0 to 100) of integer;
  constant H : int_t := (25,21,16,11,6,0,-6,-12,-18,-22,-24,-23,-19,-11,0,14,30,47,61,70,72,62,39,0,-56,-131,-222,-327,-442,-563,-681,-791,-883,-949,-982,-976,-925,-827,-682,-492,-262,0,284,578,870,1146,1394,1600,1755,1851,1884,1851,1755,1600,1394,1146,870,578,284,0,-262,-492,-682,-827,-925,-976,-982,-949,-883,-791,-681,-563,-442,-327,-222,-131,-56,0,39,62,72,70,61,47,30,14,0,-11,-19,-23,-24,-22,-18,-12,-6,0,6,11,16,21,25);
  type line_t is array (0 to 100) of signed(15 downto 0);
  signal d : line_t := (others => (others => '0'));
  signal acc : signed(39 downto 0) := (others => '0');
  signal k : integer range 0 to 101 := 0;
  signal busy : std_logic := '0';
begin
  process(clk)
    variable s : signed(39 downto 0);
  begin
    if rising_edge(clk) then
      out_valid <= '0';
      if rst = '1' then
        d <= (others => (others => '0')); busy <= '0'; data_out <= (others => '0');
      elsif busy = '0' then
        if data_valid = '1' then
          d <= data_in & d(0 to 99); acc <= (others => '0'); k <= 0; busy <= '1';
        end if;
      elsif k <= 100 then
        acc <= acc + d(k) * to_signed(H(k), 16); k <= k + 1;
      else
        s := shift_right(acc, 15);
        if s > 32767 then data_out <= to_signed(32767, 16);      -- saturation
        elsif s < -32768 then data_out <= to_signed(-32768, 16);
        else data_out <= resize(s, 16);
        end if;
        out_valid <= '1'; busy <= '0';
      end if;
    end if;
  end process;
end architecture;

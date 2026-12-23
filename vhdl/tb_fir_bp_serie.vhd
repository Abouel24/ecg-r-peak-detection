library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use std.textio.all;
use std.env.all;
entity tb_fir_bp_serie is end entity;
architecture sim of tb_fir_bp_serie is
  signal clk : std_logic := '0';
  signal rst : std_logic := '1';
  signal dv, ov : std_logic := '0';
  signal din, dout : signed(15 downto 0) := (others => '0');
begin
  clk <= not clk after 10 ns;
  dut : entity work.fir_bp_serie port map (clk, rst, dv, din, dout, ov);
  process
    file fi : text open read_mode is "entree.txt";
    file fr : text open read_mode is "attendu.txt";
    variable l : line;
    variable v, ref, n, err : integer := 0;
  begin
    wait until falling_edge(clk); wait until falling_edge(clk); rst <= '0';
    while not endfile(fi) loop
      readline(fi, l); read(l, v); readline(fr, l); read(l, ref);
      din <= to_signed(v, 16); dv <= '1'; wait until falling_edge(clk); dv <= '0';
      wait until ov = '1'; wait until falling_edge(clk);
      n := n + 1;
      if to_integer(dout) /= ref then err := err + 1; end if;
    end loop;
    report "echantillons=" & integer'image(n) & " erreurs=" & integer'image(err);
    finish;
  end process;
end architecture;

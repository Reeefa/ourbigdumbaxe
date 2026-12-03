# research handover
Status: ROM read and mapped; heroes next.
- ROM good dump (CRC32 725E0A18, header checksum OK). Kept in the scratch folder, never in the repo; re-download from Drive id 1Zw58A2hKMeCasPwfLzxzlYI03LyQU89q (the connector saves it to a file).
- No disassembler installed and installs are blocked, so docs/research/tools/m68k.py is our own; gg.py decodes public Game Genie codes to find routines.
- Code is 000000-00FFFF. Object slots 0xA4 bytes from FF07F4. Hero id at +83. Table of found routines in rom.md.
- Open question: hero id to role mapping (0 amazon likely). Check at hero select.

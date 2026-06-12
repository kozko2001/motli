{
  description = "manel-motli — Wordle for Manel";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
      in {
        devShells.default = pkgs.mkShell {
          packages = [
            pkgs.python3
            pkgs.docker
          ];
          shellHook = ''
            echo "manel-motli dev shell ready."
            echo ""
            echo "  Local preview : python -m http.server 8080 --directory src/"
            echo "  Docker build  : docker build -t motli ."
            echo "  Docker run    : docker run -p 8080:80 motli"
            echo ""
          '';
        };
      }
    );
}

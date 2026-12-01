require "digest"
require "json"
require "net/http"
require "timeout"
require "uri"

REGISTRIES = ["https://rubygems.org/downloads/", "https://gem.coop/gems/"].freeze
MAX_BYTES = 20 * 1024 * 1024

def check_package(url, expected)
  uri = URI(url)
  digest = Digest::SHA256.new
  size = 0
  actual = nil
  status = nil

  Timeout.timeout(20) do
    Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 5, max_retries: 0) do |http|
      request = Net::HTTP::Get.new(uri, "Accept-Encoding" => "identity")
      http.request(request) do |response|
        status = response.code.to_i
        case status
        when 404
          return { url: url, status: "missing", http_status: status }
        when 200
          encoding = response["content-encoding"]
          raise IOError, "Unexpected content encoding" if encoding && encoding != "identity"
          declared_size = Integer(response["content-length"], 10) if response["content-length"]
          if declared_size && !(1..MAX_BYTES).cover?(declared_size)
            raise IOError, "Package size is outside the allowed range"
          end
          response.read_body do |chunk|
            size += chunk.bytesize
            raise IOError, "Package exceeds the size limit" if size > MAX_BYTES
            digest.update(chunk)
          end
          raise IOError, "Empty or incomplete package" if size.zero? || (declared_size && size != declared_size)
          actual = digest.hexdigest
        else
          return { url: url, status: "retrieval-error", http_status: status }
        end
      end
    end
  end

  { url: url, status: actual == expected ? "matched" : "mismatch", sha256: actual, bytes: size }
rescue ArgumentError, IOError, SystemCallError, SocketError, Timeout::Error, OpenSSL::SSL::SSLError, Net::ProtocolError => error
  { url: url, status: "retrieval-error", http_status: status, error: error.message }
end

if $PROGRAM_NAME == __FILE__
  filename, expected, extra = ARGV
  unless filename && filename.match?(/\A[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}-[0-9][a-zA-Z0-9._-]{0,95}\.gem\z/) &&
      expected && expected.match?(/\A[0-9a-fA-F]{64}\z/) && extra.nil?
    warn "Usage: ruby check.rb package-version[-platform].gem EXPECTED_SHA256"
    exit 2
  end

  expected = expected.downcase
  results = REGISTRIES.map { |registry| check_package(registry + filename, expected) }
  puts JSON.pretty_generate(package: filename, expected_sha256: expected, results: results)
  exit 2 if results.any? { |result| result[:status] == "retrieval-error" }
  exit(results.all? { |result| result[:status] == "matched" } ? 0 : 1)
end
